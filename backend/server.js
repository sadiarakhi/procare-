import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import bcrypt from "bcrypt";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const app = express();

app.use(cors({ origin: '*', credentials: true, methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization'] }));
app.use(express.json());

// ============ Email setup (app will run even if there is an error) ============
let transporter;
try {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER || 'carelink.demo@gmail.com',
      pass: process.env.EMAIL_PASS || 'demo123'
    }
  });
} catch (err) { transporter = null; }

const sendEmail = async (to, subject, html) => {
  if (!transporter) return false;
  try {
    await transporter.sendMail({ from: '"CareLink" <carelink.demo@gmail.com>', to, subject, html });
    return true;
  } catch (err) { return false; }
};

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "carelink_db",
});

const upload = multer({ dest: "uploads/" });
const uploadsDir = path.resolve(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
const handleImageUpload = (req, res, next) => {
  if (req.file) { const newPath = path.join(uploadsDir, req.file.originalname); fs.renameSync(req.file.path, newPath); req.body.image = `/uploads/${req.file.originalname}`; }
  next();
};

async function setupDatabase() {
  const connection = await pool.getConnection();
  try {
    // Adding a phone column to the users table (if it doesn't exist)
    await connection.query(`CREATE TABLE IF NOT EXISTS users (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255), email VARCHAR(255) UNIQUE, password VARCHAR(255), role ENUM('admin', 'nurse', 'patient') DEFAULT 'patient', status ENUM('active', 'inactive') DEFAULT 'active')`);
    // Trying to add phone column
    try {
      await connection.query(`ALTER TABLE users ADD COLUMN phone VARCHAR(20)`);
      console.log("✅ phone column added to users");
    } catch(e) { /* column already exists */ }
    
    await connection.query(`CREATE TABLE IF NOT EXISTS profiles (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, phone VARCHAR(20), address VARCHAR(255), avatar VARCHAR(255), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS appointments (id INT AUTO_INCREMENT PRIMARY KEY, patient_id INT, nurse_id INT, nurse_name VARCHAR(255), appointment_date DATETIME DEFAULT CURRENT_TIMESTAMP, status ENUM('pending','approved','cancelled','paid','rescheduled','unassigned') DEFAULT 'pending', service_fee DECIMAL(10,2), nurse_amount DECIMAL(10,2), patient_phone VARCHAR(20), service_needed VARCHAR(100), FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS payments (id INT AUTO_INCREMENT PRIMARY KEY, patient_id INT, appointment_id INT, amount DECIMAL(10,2), status ENUM('paid','pending') DEFAULT 'pending', payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS blogs (id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255) NOT NULL, content TEXT NOT NULL, author_id INT, category VARCHAR(50), image VARCHAR(255), status ENUM('draft','published') DEFAULT 'draft', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS notifications (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, title VARCHAR(255), message TEXT, type ENUM('payment', 'appointment', 'system') DEFAULT 'system', is_read BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS nurse_payments (id INT AUTO_INCREMENT PRIMARY KEY, nurse_id INT, appointment_id INT, service_amount DECIMAL(10,2), nurse_amount DECIMAL(10,2), payment_status ENUM('pending','paid') DEFAULT 'pending', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS contact_messages (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255), email VARCHAR(255), phone VARCHAR(20), service_needed VARCHAR(100), message TEXT, selected_nurse VARCHAR(255), status ENUM('new', 'read', 'replied') DEFAULT 'new', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
    console.log("✅ Database setup completed!");
  } finally { connection.release(); }
}

// ==================== API Route ====================
app.post("/api/register", async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  try {
    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)", [name, email, hashed, role || "patient"]);
    const userId = result.insertId;
    if (phone) {
      await pool.query("INSERT INTO profiles (user_id, phone) VALUES (?, ?)", [userId, phone]);
    } else {
      await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [userId]);
    }
    await sendEmail(email, "Welcome to CareLink", `<h3>Hello ${name}</h3><p>Your account is ready.</p>`);
    res.json({ id: userId, message: "Registered successfully!" });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
  if (!rows.length) return res.status(401).json({ error: "Invalid credentials" });
  if (rows[0].status !== "active") return res.status(403).json({ error: "Account inactive" });
  const match = await bcrypt.compare(password, rows[0].password);
  if (!match) return res.status(401).json({ error: "Invalid credentials" });
  delete rows[0].password;
  // Phone numbers taken from profiles
  const [prof] = await pool.query("SELECT phone FROM profiles WHERE user_id = ?", [rows[0].id]);
  if (prof.length) rows[0].phone = prof[0].phone;
  res.json({ user: rows[0] });
});

// ========== Process Appointment (Revised, Phone Error Fixed) ==========
app.post('/api/process-appointment', async (req, res) => {
  const { name, phone, email, service, amount, method, message, nurse_name } = req.body;
  try {
    // 1. Save contact message
    await pool.query(
      "INSERT INTO contact_messages (name, email, phone, service_needed, message, selected_nurse, status) VALUES (?, ?, ?, ?, ?, ?, 'new')",
      [name || 'Anonymous', email || '', phone || '', service || 'General', message || '', nurse_name || null]
    );
    
    // 2. Extracting patient ID (phone column is not in users, so taken from profiles)
    let patientId = null;
    let patientPhone = phone || null;
    if (email) {
      const [userRows] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
      if (userRows.length) {
        patientId = userRows[0].id;
        if (!patientPhone) {
          const [prof] = await pool.query("SELECT phone FROM profiles WHERE user_id = ?", [patientId]);
          if (prof.length) patientPhone = prof[0].phone;
        }
      }
    }
    
    const serviceFee = parseFloat(amount) || 0;
    const nurseAmount = serviceFee * 0.7;
    
    // 3. Save appointment
    const [aptResult] = await pool.query(
      "INSERT INTO appointments (patient_id, nurse_name, status, service_fee, nurse_amount, patient_phone, appointment_date, service_needed) VALUES (?, ?, 'pending', ?, ?, ?, NOW(), ?)",
      [patientId, nurse_name || null, serviceFee, nurseAmount, patientPhone, service || 'General']
    );
    const appointmentId = aptResult.insertId;
    
    // 4. Nurse payment entry (if there is a nurse)
    if (nurse_name) {
      const [nurseRows] = await pool.query("SELECT id FROM users WHERE name = ? AND role = 'nurse' LIMIT 1", [nurse_name]);
      const nurseId = nurseRows.length ? nurseRows[0].id : null;
      if (nurseId) {
        await pool.query(
          "INSERT INTO nurse_payments (nurse_id, appointment_id, service_amount, nurse_amount, payment_status) VALUES (?, ?, ?, ?, 'pending')",
          [nurseId, appointmentId, serviceFee, nurseAmount]
        );
      }
    }
    
    // 5. Admin Notification
    const [[admin]] = await pool.query("SELECT id FROM users WHERE role = 'admin' AND status = 'active' LIMIT 1");
    if (admin) {
      await pool.query(
        "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'system')",
        [admin.id, 'New Booking Request', `${name} requested ${service}. Amount: ${amount} BDT. Nurse: ${nurse_name || 'Not assigned'}`]
      );
    }
    
    res.status(200).json({ success: true, message: 'Your request has been submitted successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========== Nurse appointment (with patient name and phone) ==========
app.get("/api/nurse/appointments/:nurse_name", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*, u.name AS patient_name, p.phone AS patient_phone 
       FROM appointments a 
       LEFT JOIN users u ON a.patient_id = u.id 
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE a.nurse_name = ? 
       ORDER BY a.id DESC`,
      [req.params.nurse_name]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Nurse Payment History (with own ID) ==========
app.get("/api/nurse-payments/nurse/:nurseId", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT np.*, a.service_needed, a.appointment_date 
       FROM nurse_payments np 
       JOIN appointments a ON np.appointment_id = a.id 
       WHERE np.nurse_id = ? 
       ORDER BY np.id DESC`,
      [req.params.nurseId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== All payments for admin (including patient name) ==========
app.get("/api/payments", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, u.name AS patient_name 
       FROM payments p 
       LEFT JOIN users u ON p.patient_id = u.id 
       ORDER BY p.id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== All appointments for admin (including patient name) ==========
app.get("/api/appointments", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*, u.name AS patient_name 
       FROM appointments a 
       LEFT JOIN users u ON a.patient_id = u.id 
       ORDER BY a.id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Nurse Payment (All for Admin) ==========
app.get("/api/nurse-payments", async (req, res) => {
  const { status } = req.query;
  try {
    let query = `
      SELECT np.*, u.name AS nurse_name, a.service_needed 
      FROM nurse_payments np 
      JOIN users u ON np.nurse_id = u.id 
      JOIN appointments a ON np.appointment_id = a.id
    `;
    if (status && status !== 'all') query += ` WHERE np.payment_status = '${status}'`;
    query += ` ORDER BY np.id DESC`;
    const [rows] = await pool.query(query);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Paying nurse payments ==========
app.post("/api/nurse-payments/pay", async (req, res) => {
  const { nurse_payment_id } = req.body;
  try {
    await pool.query("UPDATE nurse_payments SET payment_status = 'paid' WHERE id = ?", [nurse_payment_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Contact Message (All) ==========
app.get("/api/contact-messages", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM contact_messages ORDER BY created_at DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/contact-messages", async (req, res) => {
  const { name, email, phone, service_needed, message, selected_nurse } = req.body;
  if (!name || !email) return res.status(400).json({ error: "Name and email required" });
  try {
    const [result] = await pool.query(
      "INSERT INTO contact_messages (name, email, phone, service_needed, message, selected_nurse, status) VALUES (?, ?, ?, ?, ?, ?, 'new')",
      [name, email, phone, service_needed, message, selected_nurse]
    );
    const [[admin]] = await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
    if (admin) {
      await pool.query(
        "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'system')",
        [admin.id, "New Contact Message", `${name} sent a message: ${(message || '').substring(0, 100)}`]
      );
    }
    res.status(201).json({ success: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/contact-messages/:id", async (req, res) => {
  const { status } = req.body;
  try {
    await pool.query("UPDATE contact_messages SET status = ? WHERE id = ?", [status, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/contact-messages/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM contact_messages WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Other endpoints ==========
app.get("/api/users", async (req, res) => {
  try { 
    const [rows] = await pool.query(`SELECT u.id, u.name, u.email, u.role, u.status, p.phone 
      FROM users u LEFT JOIN profiles p ON u.id = p.user_id`); 
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/users", async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  try { 
    const hashed = await bcrypt.hash(password, 10); 
    const [result] = await pool.query("INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, 'active')", [name, email, hashed, role || 'patient']); 
    const userId = result.insertId;
    if (phone) await pool.query("INSERT INTO profiles (user_id, phone) VALUES (?, ?)", [userId, phone]);
    else await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [userId]);
    res.json({ id: userId }); 
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.patch("/api/users/:id", async (req, res) => {
  const { status } = req.body; 
  try { await pool.query("UPDATE users SET status = ? WHERE id = ?", [status, req.params.id]); res.json({ success: true }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/users/:id", async (req, res) => {
  try { await pool.query("DELETE FROM users WHERE id = ?", [req.params.id]); res.json({ success: true }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.patch("/api/appointments/:id", async (req, res) => {
  const { status, appointment_date, nurse_id } = req.body;
  try { 
    let query = "UPDATE appointments SET status = ?"; 
    const params = [status]; 
    if (appointment_date) { query += ", appointment_date = ?"; params.push(appointment_date); } 
    if (nurse_id) { query += ", nurse_id = ?"; params.push(nurse_id); } 
    query += " WHERE id = ?"; params.push(req.params.id); 
    await pool.query(query, params); 
    res.json({ success: true }); 
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/notifications/admin", async (req, res) => {
  try { 
    const [[admin]] = await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1"); 
    if (!admin) return res.json([]); 
    const [rows] = await pool.query("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC", [admin.id]); 
    res.json(rows); 
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/notifications/:id/send", async (req, res) => {
  try { 
    const [notif] = await pool.query("SELECT * FROM notifications WHERE id = ?", [req.params.id]); 
    if (notif.length) { 
      const user = await pool.query("SELECT email FROM users WHERE id = ?", [notif[0].user_id]); 
      if (user[0].length) { 
        await sendEmail(user[0][0].email, notif[0].title, `<p>${notif[0].message}</p>`); 
        await pool.query("UPDATE notifications SET is_sent = 1 WHERE id = ?", [req.params.id]); 
      } 
    } 
    res.json({ success: true }); 
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/notifications/:id", async (req, res) => {
  try { await pool.query("DELETE FROM notifications WHERE id = ?", [req.params.id]); res.json({ success: true }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/search', async (req, res) => {
  const query = req.query.q || ''; if (!query.trim()) return res.json([]);
  try { const [rows] = await pool.query("SELECT id, name, email, role FROM users WHERE name LIKE ? OR email LIKE ? LIMIT 20", [`%${query}%`, `%${query}%`]); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/dashboard/stats", async (req, res) => {
  const [[users]] = await pool.query("SELECT COUNT(*) AS count FROM users");
  const [[apts]] = await pool.query("SELECT COUNT(*) AS count FROM appointments");
  const [[nurses]] = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role='nurse'");
  res.json({ totalUsers: users.count, totalAppointments: apts.count, totalNurses: nurses.count });
});

app.get("/api/blogs", async (req, res) => {
  const [rows] = await pool.query("SELECT b.*, u.name AS author_name FROM blogs b JOIN users u ON b.author_id = u.id ORDER BY b.created_at DESC");
  res.json(rows);
});

app.post("/api/blogs", upload.single("image"), handleImageUpload, async (req, res) => {
  const { title, content, author_id, category } = req.body;
  try { await pool.query("INSERT INTO blogs (title, content, author_id, category, image, status) VALUES (?, ?, ?, ?, ?, 'published')", [title, content, author_id, category, req.body.image]); res.json({ message: "Blog created!" }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/payments", async (req, res) => {
  const { patient_id, amount, appointment_id } = req.body;
  try { 
    await pool.query("INSERT INTO payments (patient_id, amount, appointment_id, status) VALUES (?, ?, ?, 'paid')", [patient_id, amount, appointment_id]); 
    const nurseAmount = parseFloat(amount) * 0.70; 
    await pool.query("UPDATE appointments SET status = 'paid', service_fee = ?, nurse_amount = ? WHERE id = ?", [amount, nurseAmount, appointment_id]); 
    const [[apt]] = await pool.query("SELECT nurse_id FROM appointments WHERE id = ?", [appointment_id]); 
    if (apt && apt.nurse_id) { 
      await pool.query("UPDATE nurse_payments SET payment_status = 'paid' WHERE appointment_id = ?", [appointment_id]); 
    } 
    res.json({ success: true }); 
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.use('/api/*', (req, res) => { res.status(404).json({ error: `API endpoint ${req.originalUrl} not found` }); });
app.use(express.static(path.join(__dirname, "../frontend")));
app.get('*', (req, res) => { res.sendFile(path.join(__dirname, "../frontend/index.html")); });

setupDatabase().then(() => {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}).catch(err => { console.error("Failed to start server:", err); process.exit(1); });