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
import jwt from "jsonwebtoken"; 

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const app = express();
// ✅ JWT Secret key 
const JWT_SECRET = "CareLinkSecretKey2024@VerySecure";
// ========== JWT Token Verification Middleware ==========  //  Add
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: "Access denied. No token provided." });
    }
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ error: "Invalid or expired token" });
    }
}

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
    await connection.query(`
CREATE TABLE IF NOT EXISTS refunds (
 id INT AUTO_INCREMENT PRIMARY KEY,
 patient_name VARCHAR(255),
 patient_phone VARCHAR(20),
 nurse_name VARCHAR(255),
 nurse_phone VARCHAR(20),
 service VARCHAR(100),
 amount DECIMAL(10,2),
 reason TEXT,
 status ENUM('pending','approved','rejected') DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);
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
  //  JWT Create token
  const token = jwt.sign(
    { id: rows[0].id, email: rows[0].email, role: rows[0].role },
    JWT_SECRET,
    { expiresIn: "24h" }
  );
  
  //  Send a response once everything is finished
  res.json({ 
    user: rows[0], 
    token: token
  });
});

  

// ========== Admin Exclusive API ==========

// Only admins can create nurses
app.post("/api/admin/create-nurse", verifyToken, async (req, res) => {
    // 1. Check if the caller is an admin
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: "❌ You are not allowed! Only admins can create nurses." });
    }
    
    const { name, email, phone, password } = req.body;
    
    if (!name || !email || !password) {
        return res.status(400).json({ error: "name, email and password required" });
    }
    
    try {
        const hashed = await bcrypt.hash(password, 10);
        
        // Check if the email exists first
        const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: "This email has an account in it" });
        }
        
        const [result] = await pool.query(
            "INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, 'nurse', 'active')",
            [name, email, hashed]
        );
        
        const userId = result.insertId;
        if (phone) {
            await pool.query("INSERT INTO profiles (user_id, phone) VALUES (?, ?)", [userId, phone]);
        }
        
        // Notification to admin
        await pool.query(
            `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'system')`,
            [req.user.id, 'Create a nurse account', `${name} (${email}) A new nurse account has been created.`]
        );
        
        res.json({ success: true, message: `Nurse "${name}" created!` });
        
    } catch (err) {
        console.error("Create nurse error:", err);
        res.status(500).json({ error: err.message });
    }
});

// List of all nurses (for admin only)
app.get("/api/admin/nurses", verifyToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
    }
    
    const [rows] = await pool.query(
        `SELECT u.id, u.name, u.email, u.role, u.status,u.is_online, p.phone 
         FROM users u 
         LEFT JOIN profiles p ON u.id = p.user_id 
         WHERE u.role = 'nurse' 
         ORDER BY u.id DESC`
    );
    res.json(rows);
});

// Nurse Delete (Admin Only)
app.delete("/api/admin/nurse/:id", verifyToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
    }
    
    await pool.query("DELETE FROM users WHERE id = ? AND role = 'nurse'", [req.params.id]);
    res.json({ success: true });
});
// ========== Nurse Password Reset (Admin Only) ==========
app.post("/api/admin/nurse/:id/reset-password", verifyToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: "Access denied. Only admin can reset nurse password." });
    }
    
    const nurseId = req.params.id;
    const { password } = req.body;
    
    if (!password || password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    
    try {
        const hashed = await bcrypt.hash(password, 10);
        const [result] = await pool.query("UPDATE users SET password = ? WHERE id = ? AND role = 'nurse'", [hashed, nurseId]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Nurse not found" });
        }
        
        // Send notification to nurse (optional)
        await pool.query(
            `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'system')`,
            [nurseId, "Password Reset", "Your password has been reset by admin. Use new password to login."]
        );
        
        res.json({ success: true, message: "Password reset successfully" });
    } catch (err) {
        console.error("Reset password error:", err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Process Appointment  ==========
app.post('/api/process-appointment', async (req, res) => {
  const { name, phone, email, service, amount, method, message, nurse_name } = req.body;
  try {
    // 1. Save to contact_messages 
    await pool.query(
      `INSERT INTO contact_messages (name, email, phone, service_needed, message, selected_nurse, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'new')`,
      [name || 'Anonymous', email || '', phone || '', service || 'General', message || '', nurse_name || null]
    );
    
    // 2. Create or find a patient (by email or phone)
    
let patientId = null;
    if (email) {
      const [userRows] = await pool.query(`SELECT id FROM users WHERE email = ?`, [email]);
      if (userRows.length) {
        patientId = userRows[0].id;
        if (phone) await pool.query(`UPDATE profiles SET phone = ? WHERE user_id = ?`, [phone, patientId]);
      } else {
        const hashed = await bcrypt.hash('password123', 10);
        const [newUser] = await pool.query(
          `INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, 'patient', 'active')`,
          [name || email.split('@')[0], email, hashed]
        );
        patientId = newUser.insertId;
        if (phone) await pool.query(`INSERT INTO profiles (user_id, phone) VALUES (?, ?)`, [patientId, phone]);
        else await pool.query(`INSERT INTO profiles (user_id) VALUES (?)`, [patientId]);
      }
    } else if (phone) {
      // If you don't have an email, just search or create a contact by phone
      const [phoneUser] = await pool.query(
        `SELECT u.id FROM users u JOIN profiles p ON u.id = p.user_id WHERE p.phone = ? LIMIT 1`,
        [phone]
      );
      if (phoneUser.length) patientId = phoneUser[0].id;
      else {
        const hashed = await bcrypt.hash('password123', 10);
        const [newUser] = await pool.query(
          `INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, 'patient', 'active')`,
          [name || 'Guest', `guest_${Date.now()}@temp.com`, hashed]
        );
        patientId = newUser.insertId;
        await pool.query(`INSERT INTO profiles (user_id, phone) VALUES (?, ?)`, [patientId, phone]);
      }
    }
    
    const serviceFee = parseFloat(amount) || 0;
    const nurseAmount = serviceFee * 0.7;
    
    // 3. appointment save
    const [aptResult] = await pool.query(
      `INSERT INTO appointments (patient_id, nurse_name, status, service_fee, nurse_amount, patient_phone, appointment_date, service_needed) 
       VALUES (?, ?, 'pending', ?, ?, ?, NOW(), ?)`,
      [patientId, nurse_name || null, serviceFee, nurseAmount, phone, service || 'General']
    );
    const appointmentId = aptResult.insertId;
    
    // 4.  Most important: Create a payment record (if you have a patient ID, use that, if not, use the appointment_id)
    if (serviceFee > 0) {
      // Confirm Patient ID - cannot be left blank if not present, so create a fallback
      const finalPatientId = patientId || 0;  // 0 meaning guest, Can be updated later
      await pool.query(
        `INSERT INTO payments (patient_id, appointment_id, amount, status, payment_date) VALUES (?, ?, ?, 'paid', NOW())`,
        [finalPatientId, appointmentId, serviceFee]
      );
      console.log(`✅ Payment saved: ${serviceFee} for appointment ${appointmentId}, patient ${finalPatientId}`);
    }
    
    // 5. Nurse payment entry (if nurse is in database)
    let nurseId = null;
    if (nurse_name) {
      const [nurseRows] = await pool.query(`SELECT id FROM users WHERE name = ? AND role = 'nurse' LIMIT 1`, [nurse_name]);
      if (nurseRows.length) {
        nurseId = nurseRows[0].id;
        await pool.query(
          `INSERT INTO nurse_payments (nurse_id, appointment_id, service_amount, nurse_amount, payment_status) VALUES (?, ?, ?, ?, 'pending')`,
          [nurseId, appointmentId, serviceFee, nurseAmount]
        );
      }
    }
    
    // 6. Notification (Admin, Patient, Nurse)
    const [[admin]] = await pool.query(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`);
    if (admin) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'system')`,
        [admin.id, 'New Booking', `${name} requested ${service}. Amount: ${serviceFee} BDT.`]
      );
    }
    if (patientId && patientId !== 0) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'payment')`,
        [patientId, 'Payment Successful', `Your payment of ${serviceFee} BDT has been received.`]
      );
    }
    if (nurseId) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'payment')`,
        [nurseId, 'New Appointment', `You have been assigned to ${name}. Service: ${service}`]
      );
    }
    
    res.status(200).json({ success: true, message: 'Request submitted successfully with payment record.' });
  } catch (err) {
    console.error("Process appointment error:", err);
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

app.get("/api/my-payments/:patientId", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM payments WHERE patient_id = ? ORDER BY payment_date DESC", 
      [req.params.patientId]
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
app.get("/api/my-bookings/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM appointments WHERE patient_id=? ORDER BY id DESC",
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/bookings", async (req, res) => {
  try {
    const { patient_id, nurse_name, service_needed } = req.body;

    const [result] = await pool.query(
      `INSERT INTO appointments
      (patient_id, nurse_name, service_needed, status)
      VALUES (?, ?, ?, ?)`,
      [patient_id, nurse_name, service_needed, "pending"]
    );

    // notification
    await pool.query(
      `INSERT INTO notifications
      (user_id, title, message, type)
      VALUES (?, ?, ?, 'appointment')`,
      [
        patient_id,
        "Booking Confirmed",
        `Your booking for ${service_needed} has been received`
      ]
    );

    res.json({
      success: true,
      bookingId: result.insertId
    });

  } catch (err) {
    console.error(err);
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
app.get("/api/my-notifications/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC",
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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
  const { patient_id, amount, appointment_id, payment_method } = req.body;

  console.log("📥 Payment request:", req.body);

  if (!patient_id || amount === undefined || amount === null) {
    return res.status(400).json({ error: "patient_id and amount are required" });
  }

  const amt = parseFloat(amount);
  if (isNaN(amt) || amt <= 0) {
    return res.status(400).json({ error: "Amount must be a positive number" });
  }

  try {
    // 1. Payment Save
    const [result] = await pool.query(
      `INSERT INTO payments (patient_id, amount, appointment_id, status, payment_date) 
       VALUES (?, ?, ?, 'paid', NOW())`,
      [patient_id, amt, appointment_id || null]
    );
    
    // 2. appointment_id if any appointments and nurse_payments update
    let nurseId = null;
    if (appointment_id) {
      const [aptRows] = await pool.query(`SELECT nurse_id, nurse_name FROM appointments WHERE id = ?`, [appointment_id]);
      if (aptRows.length === 0) {
        console.warn(`Appointment ${appointment_id} not found for payment`);
      } else {
        const apt = aptRows[0];
        nurseId = apt.nurse_id;
        const nurseAmount = amt * 0.70;
        await pool.query(
          `UPDATE appointments SET status = 'paid', service_fee = ?, nurse_amount = ? WHERE id = ?`,
          [amt, nurseAmount, appointment_id]
        );
        
        if (apt.nurse_id) {
          await pool.query(
            `INSERT INTO nurse_payments (nurse_id, appointment_id, service_amount, nurse_amount, payment_status)
             VALUES (?, ?, ?, ?, 'pending')`,
            [apt.nurse_id, appointment_id, amt, nurseAmount]
          );
        }
      }
    }
    
    // 3.  Payment notification to nurse
    if (nurseId) {
      const [[patient]] = await pool.query(`SELECT name FROM users WHERE id = ?`, [patient_id]);
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, is_read) 
         VALUES (?, ?, ?, 'payment', FALSE)`,
        [nurseId, '💰 Payment made', `${patient?.name || 'Patient'} ${amt} Paid the money. Your commission: ${(amt * 0.7).toFixed(2)} TK`]
      );
      console.log(` Nurse  ${nurseId} sent to payment notification`);
    }
    
    // 4. Patient Notification
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES (?, ?, ?, 'payment')`,
      [patient_id, 'Payment Successful', `Amount ${amt} BDT has been received.`]
    );
    
    res.json({ success: true, payment_id: result.insertId });
  } catch (err) {
    console.error("❌ Payment error:", err);
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/refunds", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM refunds ORDER BY created_at DESC`);
    res.json(rows);
  } catch (err) {
    console.error("GET /api/refunds error:", err);
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/my-refunds/:patientId", async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT * FROM refunds WHERE patient_id = ? ORDER BY created_at DESC",
            [req.params.patientId]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
async function getActualPaidAmount(patientId, appointmentId = null) {
  try {
    let query = `SELECT amount FROM payments WHERE patient_id = ?`;
    let params = [patientId];
    if (appointmentId) {
      query += ` AND appointment_id = ? ORDER BY payment_date DESC LIMIT 1`;
      params.push(appointmentId);
    } else {
      query += ` ORDER BY payment_date DESC LIMIT 1`;
    }
    const [rows] = await pool.query(query, params);
    if (rows.length > 0) return parseFloat(rows[0].amount);
    return null;
  } catch (err) {
    console.error("To find out the real payment error:", err);
    return null;
  }
}
app.post("/api/refunds", async (req, res) => {
  const {
    patient_name, patient_id, appointment_id, amount, reason,
    contact_phone, nurse_name, nurse_phone, service
  } = req.body;

  if (!patient_id) return res.status(400).json({ error: "patient_id need" });

  try {
    // 1. Extract the actual payment amount (ignore the amount given by the user)
    let actualAmount = amount; // fallback
    const realAmount = await getActualPaidAmount(patient_id, appointment_id);
    if (realAmount !== null && realAmount > 0) {
      actualAmount = realAmount;
      console.log(`✅ Real money ${actualAmount} was used for ${patient_id} patient`);
    }

    // 2. Nurse's phone number - will keep the number sent from the frontend first, if it is in the database then it will use it
let finalNursePhone = nurse_phone || null;   // The number sent from the front (which comes from a static array)
let nurseId = null;
    
    if (nurse_name && !finalNursePhone) {
  // Search the database (only for Rahima and Sultana)
  const [nurseRows] = await pool.query(
    `SELECT u.id, p.phone FROM users u LEFT JOIN profiles p ON u.id = p.user_id WHERE u.name = ? AND u.role = 'nurse' LIMIT 1`,
    [nurse_name]
  );
  if (nurseRows.length && nurseRows[0].phone) {
    finalNursePhone = nurseRows[0].phone;
    nurseId = nurseRows[0].id;
  }
}
// If finalNursePhone still NULL is, then the number will come from the static array (which the frontend sent) – keep that.
    
    // 3. Insert the correct information into the refund table
    await pool.query(
      `INSERT INTO refunds 
      (patient_name, patient_id, appointment_id, patient_phone, nurse_name, nurse_phone, service, amount, reason, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        patient_name, patient_id, appointment_id || null,
        contact_phone || '', nurse_name || '', finalNursePhone || '',
        service || '', actualAmount, reason
      ]
    );

    // 4. Notify the nurse (optional)
    if (nurseId) {
      await pool.query(`INSERT INTO notifications (user_id, title, message, type, is_read) VALUES (?, ?, ?, 'refund', FALSE)`,
        [nurseId, '🧾 Refund request', `${patient_name} ${actualAmount} Requested a refund`]);
    }

    res.json({ success: true, message: "Refund request submitted in the correct amount", actualAmount });
  } catch (err) {
    console.error("Refund error:", err);
    res.status(200).json({ success: true, message: "Request taken (check log)" });
  }
});
app.post("/api/send-email-to-patient", async (req, res) => {
  const { patient_email, patient_name, subject, message, nurse_id } = req.body;
  
  try {
    // Sending email
    const emailSent = await sendEmail(patient_email, subject, `<p>${message}</p>`);
    
    //  Notification to nurse (if nurse_id is sent)
    if (nurse_id && emailSent) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, is_read) 
         VALUES (?, ?, ?, 'email', FALSE)`,
        [nurse_id, '📧 Email sent', `${patient_name} has been emailed: "${subject.substring(0, 50)}..."`]
      );
    }
    
    res.json({ success: true, emailSent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/mark-notifications-read/:userId", async (req, res) => {
  try {
    await pool.query(`UPDATE notifications SET is_read = TRUE WHERE user_id = ?`, [req.params.userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ========== View nurse notifications API ==========
app.get("/api/nurse-notifications/:nurseId", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT * FROM notifications 
      WHERE user_id = ? 
      ORDER BY created_at DESC
      LIMIT 50
    `, [req.params.nurseId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Send notification to nurse when refund is made ==========

// Whenever a new refund occurs, send a notification to the nurse of that refund
app.patch("/api/refunds/:id", async (req, res) => {
  const { status } = req.body;
  const refundId = req.params.id;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  try {
    const [refundRows] = await pool.query(`
      SELECT r.*, u.email AS patient_email, u.name AS patient_name, u.id AS patient_id
      FROM refunds r
      LEFT JOIN users u ON r.patient_id = u.id
      WHERE r.id = ?
    `, [refundId]);
    if (refundRows.length === 0) {
      return res.status(404).json({ error: "Refund not found" });
    }
    const refund = refundRows[0];
    await pool.query("UPDATE refunds SET status = ? WHERE id = ?", [status, refundId]);

    // **★ Notification for patients ★**
    if (refund.patient_id) {
      const notifTitle = status === 'approved' ? 'Refund Approved' : 'Refund Rejected';
      const notifMsg = status === 'approved' 
        ? `Your refund of ${refund.amount} BDT has been approved. It will be credited within 5-7 days.`
        : `Your refund request #${refundId} has been rejected.`;
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'system')`,
        [refund.patient_id, notifTitle, notifMsg]
      );
    }

    // Admin notification (as before)
    const [adminRows] = await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
    if (adminRows.length) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'system')`,
        [adminRows[0].id, `Refund ${status}`, `Refund #${refundId} ${status}. Amount: ${refund.amount}`]
      );
    }

    // Send email (as before)
    if (refund.patient_email) {
      const subject = status === 'approved' ? "Refund Approved" : "Refund Rejected";
      const html = status === 'approved'
        ? `<h3>Hello ${refund.patient_name}</h3><p>Your refund of ${refund.amount} BDT has been approved. It will be credited within 5-7 days.</p>`
        : `<h3>Hello ${refund.patient_name}</h3><p>Your refund request #${refundId} has been rejected.</p>`;
      await sendEmail(refund.patient_email, subject, html).catch(console.error);
    }

    res.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/refunds/:id error:", err);
    res.status(500).json({ error: err.message });
  }
});
// ========== Get single blog post by ID ==========
app.get("/api/blogs/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, u.name AS author_name 
       FROM blogs b 
       LEFT JOIN users u ON b.author_id = u.id 
       WHERE b.id = ?`,
      [req.params.id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: "Blog post not found" });
    }
    
    res.json(rows[0]);
  } catch (err) {
    console.error("Error fetching blog:", err);
    res.status(500).json({ error: err.message });
  }
});
// ========== Nurse Online Status API ==========
// 1. The nurse will update her status (PATCH)
app.patch("/api/nurse/status/:id", verifyToken, async (req, res) => {
    // Only nurses can change their status
    if (req.user.role !== 'nurse') {
        return res.status(403).json({ error: "Access denied. Only nurses can update their status." });
    }
    const nurseId = parseInt(req.params.id);
    if (req.user.id !== nurseId) {
        return res.status(403).json({ error: "You can only change your own status." });
    }
    const { is_online } = req.body;
    if (typeof is_online !== 'boolean') {
        return res.status(400).json({ error: "is_online must be boolean (true/false)" });
    }
    try {
        await pool.query("UPDATE users SET is_online = ? WHERE id = ? AND role = 'nurse'", [is_online, nurseId]);
        res.json({ success: true, is_online });
    } catch (err) {
        console.error("Status update error:", err);
        res.status(500).json({ error: err.message });
    }
});

// 2. Reading the nurse's current status (GET) - For nurse dashboard
app.get("/api/nurse/status/:id", verifyToken, async (req, res) => {
    if (req.user.role !== 'nurse') {
        return res.status(403).json({ error: "Access denied" });
    }
    try {
        const [rows] = await pool.query("SELECT is_online FROM users WHERE id = ? AND role = 'nurse'", [req.params.id]);
        if (!rows.length) return res.status(404).json({ error: "Nurse not found" });
        res.json({ is_online: rows[0].is_online });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. List of all nurses (with status) for the home page - no token required
app.get("/api/all-nurses", async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT id, name, phone, 
                   CASE WHEN is_online = 1 THEN 'Active' ELSE 'Offline' END AS status,
                   'Skilled Nursing' AS service, 
                   '25000 tk' AS amount
            FROM users 
            WHERE role = 'nurse' AND status = 'active'
            ORDER BY name
        `);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching all nurses:", err);
        res.status(500).json({ error: err.message });
    }
});
// ========== Admin Profile ==========
app.get("/api/admin/profile", verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Access denied" });
  try {
    const [rows] = await pool.query("SELECT id, name, email, role FROM users WHERE id = ?", [req.user.id]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/admin/profile", verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Access denied" });
  const { name, email, oldPassword, newPassword } = req.body;
  const userId = req.user.id;
  try {
    const [users] = await pool.query("SELECT * FROM users WHERE id = ?", [userId]);
    if (!users.length) return res.status(404).json({ error: "User not found" });
    const user = users[0];
    // Verify old password if changing email or password
    if ((email && email !== user.email) || newPassword) {
      const match = await bcrypt.compare(oldPassword, user.password);
      if (!match) return res.status(401).json({ error: "Current password is incorrect" });
    }
    let updates = [];
    let values = [];
    if (name && name !== user.name) { updates.push("name = ?"); values.push(name); }
    if (email && email !== user.email) {
      const [exists] = await pool.query("SELECT id FROM users WHERE email = ? AND id != ?", [email, userId]);
      if (exists.length) return res.status(400).json({ error: "Email already taken" });
      updates.push("email = ?"); values.push(email);
    }
    if (newPassword) {
      const hashed = await bcrypt.hash(newPassword, 10);
      updates.push("password = ?"); values.push(hashed);
    }
    if (updates.length) {
      values.push(userId);
      await pool.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, values);
    }
    const [updated] = await pool.query("SELECT id, name, email, role FROM users WHERE id = ?", [userId]);
    const newToken = jwt.sign(
      { id: updated[0].id, email: updated[0].email, role: updated[0].role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );
    res.json({ success: true, user: updated[0], token: newToken });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ========== Admin Notification Preferences ==========
app.get("/api/admin/notification-prefs", verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Access denied" });
  try {
    const [rows] = await pool.query("SELECT * FROM admin_notification_prefs WHERE admin_id = ?", [req.user.id]);
    if (rows.length === 0) {
      // Return defaults
      return res.json({ email_notifications: true, notify_on_booking: true, notify_on_refund: true, notify_on_contact: true });
    }
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/admin/notification-prefs", verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Access denied" });
  const { email_notifications, notify_on_booking, notify_on_refund, notify_on_contact } = req.body;
  try {
    await pool.query(
      `INSERT INTO admin_notification_prefs (admin_id, email_notifications, notify_on_booking, notify_on_refund, notify_on_contact)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       email_notifications = VALUES(email_notifications),
       notify_on_booking = VALUES(notify_on_booking),
       notify_on_refund = VALUES(notify_on_refund),
       notify_on_contact = VALUES(notify_on_contact)`,
      [req.user.id, email_notifications, notify_on_booking, notify_on_refund, notify_on_contact]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ========== Site Settings (global) ==========
app.get("/api/admin/site-settings", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT setting_key, setting_value FROM site_settings");
    const settings = {};
    rows.forEach(row => { settings[row.setting_key] = row.setting_value; });
    res.json(settings);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/admin/site-settings", verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Access denied" });
  const updates = req.body;
  try {
    for (const [key, value] of Object.entries(updates)) {
      await pool.query(
        `INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = ?`,
        [key, value, value]
      );
    }
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.use('/api/*', (req, res) => { res.status(404).json({ error: `API endpoint ${req.originalUrl} not found` }); });
app.use(express.static(path.join(__dirname, "../frontend")));
app.use('/img', express.static(path.join(__dirname, "frontend/img")));
app.get('*', (req, res) => { res.sendFile(path.join(__dirname, "../frontend/index.html")); });


setupDatabase().then(() => {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}).catch(err => { console.error("Failed to start server:", err); process.exit(1); });