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

// ✅ CORS Configuration (ONLY ONCE)
app.use(cors({
  origin: '*', // Allow all origins (for development)
  credentials: true,
  methods: ['GET', 'POST', 'PUT','PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// ✅ Email Transporter Setup
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'carelink.demo@gmail.com',
    pass: process.env.EMAIL_PASS || 'demo123'
  }
});

// ✅ Email Function 
const sendEmail = async (to, subject, html) => {
  try {
    let msg = await transporter.sendMail({ from: '"CareLink" <carelink.demo@gmail.com>', to, subject, html });
    console.log("Email sent:", msg);
    return true;
  } catch (err) {
    console.log("Email simulation:", subject);
    return true;
  }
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

// বর্তমান ফোল্ডার স্ট্রাকচার অনুযায়ী পাথ ঠিক করা:
app.use(express.static(path.join(__dirname, "../frontend"))); 

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

const handleImageUpload = (req, res, next) => {
  if (req.file) {
    const newPath = path.join(uploadsDir, req.file.originalname);
    fs.renameSync(req.file.path, newPath);

    req.body.image = `/uploads/${req.file.originalname}`;
  }
  next();
};

async function setupDatabase() {
  const connection = await pool.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'nurse', 'patient') DEFAULT 'patient',
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_by_admin BOOLEAN DEFAULT FALSE
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS profiles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        phone VARCHAR(20),
        address VARCHAR(255),
        avatar VARCHAR(255),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT,
        nurse_id INT,
        appointment_date DATETIME,
        status ENUM('pending','approved','cancelled','rescheduled','unassigned') DEFAULT 'pending',
        FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (nurse_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT,
        appointment_id INT,
        amount DECIMAL(10,2),
        status ENUM('paid','pending') DEFAULT 'pending',
        payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS blogs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        excerpt TEXT,
        category VARCHAR(50),
        fullContent TEXT,
        date DATETIME,
        image VARCHAR(255),
        author_id INT,
        status ENUM('draft','published') DEFAULT 'draft',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type ENUM('payment', 'appointment', 'system') DEFAULT 'system',
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS nurse_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nurse_id INT,
        appointment_id INT,
        service_amount DECIMAL(10,2),
        commission_percentage DECIMAL(5,2) DEFAULT 70.00,
        nurse_amount DECIMAL(10,2),
        payment_status ENUM('pending','paid') DEFAULT 'pending',
        payment_date TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (nurse_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        service_needed VARCHAR(100),
        message TEXT,
        status ENUM('new', 'read', 'replied') DEFAULT 'new',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("✅ Database setup completed!");
  } catch (err) {
    console.error("❌ Database setup error:", err);
  } finally {
    connection.release();
  }
}

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

// FIXED: /api/register - Auto Profile + Admin Notification
app.post("/api/register", async (req, res) => {
  const { name, email, password, role } = req.body;
  const hashedPassword = await bcrypt.hash(req.body.password, 10);
// hashedPassword টি ডাটাবেজে সেভ 

  if (!name || !email || !password)
    return res.status(400).json({ error: "Missing required fields" });

  try {
    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [name, email, hashed, role || "patient"]
    );

    // AUTO CREATE PROFILE
    await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [result.insertId]);

    // ADMIN NOTIFICATION (Dynamic admin ID)
    const [[admin]] = await pool.query("SELECT id FROM users WHERE role = 'admin' AND status = 'active' LIMIT 1");
    if (admin) {
      await pool.query(
        "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)",
        [
          admin.id,
          `New ${role} Registered`,
          `${name} (${email}) has registered.`,
          "system"
        ]
      );
    }

    // Welcome Email to User
    await sendEmail(email, "Welcome to CareLink",
      `<h3>Hello ${name}</h3><p>Your account is ready.</p>`
    );

    res.json({ id: result.insertId, message: "Registered successfully!" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY")
      return res.status(400).json({ error: "Email already exists" });

    res.status(500).json({ error: err.message });
  }
});

// ADMIN CREATE USER ENDPOINT
app.post("/api/users", async (req, res) => {
  const { name, email, password, role } = req.body;
  console.log("Admin creating user:", { name, email, role });

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, ?)",
      [name, email, hashedPassword, role, true]
    );

    const userId = result.insertId;

    // AUTO CREATE PROFILE
    await pool.query(
      "INSERT INTO profiles (user_id, phone, address, avatar) VALUES (?, ?, ?, ?)",
      [userId, '', '', null]
    );

    // Notification to admin
    const [[admin]] = await pool.query("SELECT id FROM users WHERE role = 'admin' AND status = 'active' LIMIT 1");
    if (admin) {
      await pool.query(
        "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)",
        [
          admin.id,
          "New User Created",
          `Admin created ${name} (${role}) - Email: ${email}`,
          "system"
        ]
      );
    }

    res.json({
      id: userId,
      message: "User created successfully! Profile created.",
      credentials: {
        email: email,
        password: password,
        login_url: "http://127.0.0.1:5500/frontend/pages/register.html"
      }
    });

  } catch (err) {
    console.error("Error creating user:", err);
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: "Email already exists" });
    } else {
      res.status(500).json({ error: "Failed to create user: " + err.message });
    }
  }
});

// ADMIN: Get Notifications
app.get("/api/notifications/admin", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM notifications ORDER BY created_at DESC"  //removed user_id filter to show all notifications to admin
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN: Send Email from Notification
app.post("/api/notifications/:id/send", async (req, res) => {
  const { id } = req.params;
  try {
    const [[noti]] = await pool.query("SELECT * FROM notifications WHERE id = ?", [id]);
    if (!noti) return res.status(404).json({ error: "Not found" });

    const data = JSON.parse(noti.data || '{}');
    await sendEmail(
      data.email,
      noti.title,
      `<p>${noti.message}</p><p>Login: <a href="http://localhost:3000/register.html">Click Here</a></p>`
    );

    await pool.query("UPDATE notifications SET is_sent = 1, sent_at = NOW() WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN: Delete Notification
app.delete("/api/notifications/:id", async (req, res) => {
  const { id } = req.params;
  await pool.query("DELETE FROM notifications WHERE id = ? AND user_id = 3", [id]);
  res.json({ success: true });
});

// ✅ LOGIN
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  const [rows] = await pool.query(
    "SELECT id, name, email, role, status, password FROM users WHERE email = ?",
    [email]
  );

  if (!rows.length)
    return res.status(401).json({ error: "Invalid credentials" });

  const user = rows[0];
  console.log("Database user found:", user);
  // status check
  if (user.status !== "active") {
    return res.status(403).json({ error: "Account is inactive. Contact admin." });
  }
  const match = await bcrypt.compare(password, user.password);


  if (!match)
    return res.status(401).json({ error: "Invalid credentials" });

  delete user.password;

  res.json({ user });
});

// ✅ Get All Users
app.get("/api/users", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, role, status FROM users"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// ✅ Update User
app.patch("/api/users/:id", async (req, res) => {
  const { id } = req.params;
  const { name, email, role, status } = req.body;
  try {
    await pool.query(
      "UPDATE users SET name = ?, email = ?, role = ?, status = ? WHERE id = ?",
      [name, email, role, status, id]
    );
    res.json({ message: "User updated successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update user: " + err.message });
  }
});

// ✅ Delete User
app.delete("/api/users/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM users WHERE id = ?", [id]);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user: " + err.message });
  }
});


app.get("/api/appointments", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*, p.name AS patient_name, n.name AS nurse_name
       FROM appointments a
       LEFT JOIN users p ON a.patient_id = p.id
       LEFT JOIN users n ON a.nurse_id = n.id
       ORDER BY a.id DESC`
    );
    
    // ডাটাবেস থেকে পাওয়া ভ্যালুগুলো ঠিকভাবে পাঠাচ্ছে কি না তা চেক করার জন্য
    res.json(rows);
  } catch (err) {
    console.error("Fetch Error:", err);
    res.status(500).json({ error: "Failed to fetch appointments" });
  }
});

app.get("/api/appointments/patient/:patient_id", async (req, res) => {
  const { patient_id } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT a.*, u.name as nurse_name 
       FROM appointments a 
       LEFT JOIN users u ON a.nurse_id = u.id 
       WHERE a.patient_id = ?`,
      [patient_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch patient appointments" });
  }
});

app.post("/api/appointments", async (req, res) => {
  const { patient_id, nurse_id, appointment_date, status } = req.body;
  if (!patient_id || !appointment_date)
    return res.status(400).json({ error: "Missing required fields" });

  try {
    const [result] = await pool.query(
      "INSERT INTO appointments (patient_id, nurse_id, appointment_date, status) VALUES (?, ?, ?, ?)",
      [patient_id, nurse_id || null, appointment_date, status || "pending"]
    );
    res.json({
      id: result.insertId,
      message: "Appointment created successfully",
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create appointment: " + err.message });
  }
});

app.patch("/api/appointments/:id", async (req, res) => {
  const { id } = req.params;
  const { status, nurse_id, appointment_date } = req.body;
  try {
    const updates = [];
    const values = [];
    if (status) {
      updates.push("status = ?");
      values.push(status);
    }
    if (nurse_id) {
      updates.push("nurse_id = ?");
      values.push(nurse_id);
    }
    if (appointment_date) {
      updates.push("appointment_date = ?");
      values.push(appointment_date);
    }
    if (!updates.length)
      return res.status(400).json({ error: "No updates provided" });

    values.push(id);
    await pool.query(
      `UPDATE appointments SET ${updates.join(", ")} WHERE id = ?`,
      values
    );
    res.json({ message: "Appointment updated successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update appointment: " + err.message });
  }
});

// ✅ Payments APIs
app.get("/api/payments", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, u.name AS patient_name, a.id AS appointment_id 
       FROM payments p 
       JOIN users u ON p.patient_id = u.id
       LEFT JOIN appointments a ON p.appointment_id = a.id`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch payments" });
  }
});

app.get("/api/payments/patient/:patient_id", async (req, res) => {
  const { patient_id } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT p.*, a.id AS appointment_id 
       FROM payments p 
       LEFT JOIN appointments a ON p.appointment_id = a.id
       WHERE p.patient_id = ? 
       ORDER BY p.created_at DESC`,
      [patient_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch patient payments" });
  }
});
app.post("/api/payments", async (req, res) => {
  const { patient_id, amount, status, payment_method, payment_type, appointment_id } = req.body;

  try {
    // ১. পেমেন্ট রেকর্ড ইনসার্ট করা
    await pool.query(
      "INSERT INTO payments (patient_id, amount, status, payment_method, payment_type, appointment_id) VALUES (?, ?, ?, ?, ?, ?)",
      [patient_id, amount, status || "paid", payment_method, payment_type, appointment_id]
    );

    // ২. appointments টেবিল আপডেট করা (service_fee এর সাথে status ও 'paid' হবে)
    const nurseAmount = parseFloat(amount) * 0.70;
    
    // ✅ এখানে status = 'paid' যোগ করা হয়েছে যাতে ড্যাশবোর্ড অটো আপডেট হয়
    await pool.query(
      "UPDATE appointments SET service_fee = ?, nurse_amount = ?, status = 'paid' WHERE id = ?",
      [amount, nurseAmount, appointment_id]
    );

    // ৩. নার্স পেমেন্ট হিস্ট্রিতে ডাটা পাঠানো
    const [[apt]] = await pool.query("SELECT nurse_id FROM appointments WHERE id = ?", [appointment_id]);
    
    if (apt && apt.nurse_id) {
      await pool.query(
        "INSERT INTO nurse_payments (nurse_id, appointment_id, service_amount, commission_percentage, nurse_amount, payment_status, payment_date) VALUES (?, ?, ?, ?, ?, ?, NOW())",
        [apt.nurse_id, appointment_id, amount, 70.00, nurseAmount, 'paid'] 
      );
    }

    res.json({ success: true, message: "Payment successful and dashboard updated!" });
  } catch (err) {
    console.error("Payment API Error:", err);
    res.status(500).json({ error: "Server Error" });
  }
});
// ✅ Blogs APIs
app.get("/api/blogs", async (req, res) => {
  try {
    const { category } = req.query;
    let query =
      "SELECT b.*, u.name AS author_name FROM blogs b JOIN users u ON b.author_id = u.id";
    let params = [];
    if (category) {
      query += " WHERE b.category = ?";
      params.push(category);
    }
    query += " ORDER BY b.created_at DESC";
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch blogs" });
  }
});

app.get("/api/blogs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const [[blog]] = await pool.query(
      "SELECT b.*, u.name AS author_name FROM blogs b JOIN users u ON b.author_id = u.id WHERE b.id = ?",
      [id]
    );
    if (!blog) return res.status(404).json({ error: "Blog not found" });
    res.json(blog);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch blog" });
  }
});

app.post(
  "/api/blogs",
  upload.single("image"),
  handleImageUpload,
  async (req, res) => {
    const {
      title,
      content,
      excerpt,
      category,
      fullContent,
      date,
      author_id,
      status,
    } = req.body;
    const image = req.body.image || null;
    if (!title || !content || !author_id) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    try {
      const [userCheck] = await pool.query(
        "SELECT id FROM users WHERE id = ?",
        [author_id]
      );
      if (!userCheck.length) {
        return res.status(400).json({ error: "Invalid author_id" });
      }
      const [result] = await pool.query(
        "INSERT INTO blogs (title, content, excerpt, category, fullContent, date, image, author_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
          title,
          content,
          excerpt,
          category,
          fullContent,
          date,
          image,
          author_id,
          status || "draft",
        ]
      );
      res.json({ id: result.insertId, message: "Blog created successfully" });
    } catch (err) {
      console.error("Error creating blog:", err);
      res.status(500).json({ error: "Failed to create blog" });
    }
  }
);

app.post("/api/blogs/sample", async (req, res) => {
  const sampleAuthorId = 1;
  try {
    const [result] = await pool.query(
      "INSERT INTO blogs (title, content, excerpt, category, fullContent, date, author_id, status, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        "Sample Blog Post",
        "This is a sample blog post.",
        "A short excerpt for a sample post.",
        "Health",
        "This is the full content of the sample blog post, with more details and rich HTML.",
        new Date().toISOString().slice(0, 10),
        sampleAuthorId,
        "published",
        "linear-gradient(135deg, #667eea, #764ba2)",
      ]
    );
    res.json({
      id: result.insertId,
      message: "Sample blog created successfully",
    });
  } catch (err) {
    console.error("Error creating sample blog:", err);
    res.status(500).json({ error: "Failed to create sample blog" });
  }
});

app.put(
  "/api/blogs/:id",
  upload.single("image"),
  handleImageUpload,
  async (req, res) => {
    const { id } = req.params;
    const {
      title,
      content,
      excerpt,
      category,
      fullContent,
      date,
      author_id,
      status,
    } = req.body;
    const image = req.body.image || null;
    if (!title || !content || !author_id)
      return res.status(400).json({ error: "Missing required fields" });
    try {
      const [userCheck] = await pool.query(
        "SELECT id FROM users WHERE id = ?",
        [author_id]
      );
      if (!userCheck.length) {
        return res.status(400).json({ error: "Invalid author_id" });
      }
      await pool.query(
        "UPDATE blogs SET title = ?, content = ?, excerpt = ?, category = ?, fullContent = ?, date = ?, image = ?, author_id = ?, status = ? WHERE id = ?",
        [
          title,
          content,
          excerpt,
          category,
          fullContent,
          date,
          image,
          author_id,
          status,
          id,
        ]
      );
      res.json({ message: "Blog updated successfully" });
    } catch (err) {
      console.error("Error updating blog:", err);
      res.status(500).json({ error: "Failed to update blog" });
    }
  }
);

app.delete("/api/blogs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM blogs WHERE id = ?", [id]);
    res.json({ message: "Blog deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete blog" });
  }
});

// ✅ Notifications API
app.post("/api/notifications", async (req, res) => {
  const { user_id, title, message, type } = req.body;
  if (!user_id || !title || !message)
    return res.status(400).json({ error: "Missing required fields" });

  try {
    const [result] = await pool.query(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)",
      [user_id, title, message, type || "system"]
    );
    res.json({ id: result.insertId, message: "Notification sent successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to send notification: " + err.message });
  }
});

app.get("/api/notifications/user/:user_id", async (req, res) => {
  const { user_id } = req.params;
  try {
    const [rows] = await pool.query(
      "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10",
      [user_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

// ✅ Contact Messages API
app.post("/api/contact", async (req, res) => {
  const { name, email, phone, service, service_needed, message } = req.body;
  const finalService = service || service_needed || null;
  if (!name || !email || !message) {
    return res.status(400).json({ error: "Name, email and message are required" });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO contact_messages (name, email, phone, service_needed, message) VALUES (?, ?, ?, ?, ?)",
      [name, email, phone, finalService, message]
    );

    const [[admin]] = await pool.query("SELECT id FROM users WHERE role = 'admin' AND status = 'active' LIMIT 1");
    if (admin) {
      await pool.query(
        "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)",
        [
          admin.id,
          `New Contact Message from ${name}`,
          `Service: ${service || 'General'} | Message: ${message.substring(0, 100)}...`,
          "system"
        ]
      );
    }

    try {
      await transporter.sendMail({
        from: '"CareLink Support" <carelink.demo@gmail.com>',
        to: email,
        subject: 'We Received Your Message - CareLink',
        html: `
          <h2>Thank You for Contacting CareLink!</h2>
          <p>Dear <strong>${name}</strong>,</p>
          <p>We have received your message and our team will contact you within 24 hours.</p>
          <p><strong>Your Message:</strong> ${message}</p>
          <p><strong>Service Needed:</strong> ${service || 'Not specified'}</p>
          <br/>
          <p>Best regards,<br/>CareLink Team</p>
        `
      });
      console.log("Contact confirmation sent to:", email);
    } catch (emailError) {
      console.log("Contact email simulation (not actually sent):", email);
    }

    res.json({
      id: result.insertId,
      message: "Your message has been sent successfully! We'll contact you soon."
    });

  } catch (err) {
    console.error("Error saving contact message:", err);
    res.status(500).json({ error: "Failed to send message" });
  }
});

app.get("/api/contact-messages", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM contact_messages ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (err) {
    console.error("Error fetching contact messages:", err);
    res.status(500).json({ error: "Failed to fetch contact messages" });
  }
});

app.patch("/api/contact-messages/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    await pool.query(
      "UPDATE contact_messages SET status = ? WHERE id = ?",
      [status, id]
    );
    res.json({ message: "Message status updated successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update message status" });
  }
});

// ✅ Dashboard Stats
app.get("/api/dashboard/stats", async (req, res) => {
  try {
    const [[totalUsers]] = await pool.query(
      "SELECT COUNT(*) AS count FROM users"
    );
    const [[totalAppointments]] = await pool.query(
      "SELECT COUNT(*) AS count FROM appointments"
    );
    const [[pendingAppointments]] = await pool.query(
      "SELECT COUNT(*) AS count FROM appointments WHERE status='pending'"
    );
    const [[totalNurses]] = await pool.query(
      "SELECT COUNT(*) AS count FROM users WHERE role='nurse'"
    );
    const [[totalBlogs]] = await pool.query(
      "SELECT COUNT(*) AS count FROM blogs"
    );

    res.json({
      totalUsers: totalUsers.count,
      totalAppointments: totalAppointments.count,
      pendingAppointments: pendingAppointments.count,
      totalNurses: totalNurses.count,
      totalBlogs: totalBlogs.count,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
});

// ✅ Nurse Payment APIs
app.post("/api/nurse-payments/calculate", async (req, res) => {
  const { appointment_id } = req.body;

  try {
    const [[appointment]] = await pool.query(
      `SELECT a.*, p.amount as service_fee 
       FROM appointments a 
       LEFT JOIN payments p ON a.id = p.appointment_id 
       WHERE a.id = ?`,
      [appointment_id]
    );

    if (!appointment) return res.status(404).json({ error: "Appointment not found" });

    const commission = 70;
    const nurseAmount = (appointment.service_fee * commission) / 100;

    const [result] = await pool.query(
      `INSERT INTO nurse_payments (nurse_id, appointment_id, service_amount, commission_percentage, nurse_amount) 
       VALUES (?, ?, ?, ?, ?)`,
      [appointment.nurse_id, appointment_id, appointment.service_fee, commission, nurseAmount]
    );

    res.json({
      id: result.insertId,
      nurse_amount: nurseAmount,
      message: "Nurse payment calculated successfully"
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to calculate nurse payment" });
  }
});

app.get("/api/nurse-payments", async (req, res) => {
  try {
    const { status, nurse_id } = req.query;

    let query = `
      SELECT np.*, u.name as nurse_name, a.id as appointment_id
      FROM nurse_payments np
      JOIN users u ON np.nurse_id = u.id
      JOIN appointments a ON np.appointment_id = a.id
    `;

    const params = [];

    if (status && status !== 'all') {
      query += " WHERE np.payment_status = ?";
      params.push(status);
    }

    if (nurse_id) {
      if (params.length > 0) {
        query += " AND np.nurse_id = ?";
      } else {
        query += " WHERE np.nurse_id = ?";
      }
      params.push(nurse_id);
    }

    query += " ORDER BY np.created_at DESC";

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error("Error fetching nurse payments:", err);
    res.status(500).json({ error: "Failed to fetch nurse payments" });
  }
});

app.get("/api/nurse-payments/nurse/:nurse_id", async (req, res) => {
  const { nurse_id } = req.params;
  const { status } = req.query;

  try {
    let query = `
      SELECT np.*, u.name as nurse_name, a.id as appointment_id
      FROM nurse_payments np
      JOIN users u ON np.nurse_id = u.id
      JOIN appointments a ON np.appointment_id = a.id
      WHERE np.nurse_id = ?
    `;

    const params = [nurse_id];

    if (status && status !== 'all') {
      query += " AND np.payment_status = ?";
      params.push(status);
    }

    query += " ORDER BY np.created_at DESC";

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error("Error fetching nurse payments:", err);
    res.status(500).json({ error: "Failed to fetch nurse payments" });
  }
});

// নার্স পেমেন্ট স্ট্যাটাস 'paid' করার জন্য উন্নত API
app.post("/api/nurse-payments/pay", async (req, res) => {
  const { nurse_payment_id } = req.body;

  try {
    // ১. প্রথমে চেক করো পেমেন্টটি আদৌ আছে কি না
    const [payments] = await pool.query( 
      "SELECT * FROM nurse_payments WHERE id = ?",
      [nurse_payment_id]
    );
    const payment = payments[0];

    if (!payment) {
      return res.status(404).json({ error: "পেমেন্ট তথ্য পাওয়া যায়নি।" });
    }

    // ২. চেক করো পেমেন্ট আগে থেকেই সম্পন্ন কি না
    if (payment.payment_status === 'paid') {
      return res.status(400).json({ error: "এই পেমেন্টটি আগেই সম্পন্ন হয়েছে।" });
    }

    // ৩. স্ট্যাটাস আপডেট করো
    await pool.query(
      "UPDATE nurse_payments SET payment_status = 'paid', payment_date = NOW() WHERE id = ?",
      [nurse_payment_id]
    );

    // ৪. নার্সকে একটি নোটিফিকেশন পাঠাও (যদি নোটিফিকেশন টেবিল থাকে)
    await pool.query(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)",
      [
        payment.nurse_id,
        "পেমেন্ট সফল",
        `আপনার #${payment.appointment_id} অ্যাপয়েন্টমেন্টের $${payment.nurse_amount} পেমেন্ট সম্পন্ন হয়েছে।`,
        "payment"
      ]
    );

    res.json({
      success: true,
      message: "নার্স পেমেন্ট সফলভাবে সম্পন্ন হয়েছে।",
      payment_id: nurse_payment_id
    });

  } catch (err) {
    console.error("Error paying nurse:", err);
    res.status(500).json({ error: "সার্ভার এরর: " + err.message });
  }
});

// ✅ SEND NOTIFICATION EMAIL (Admin → Nurse)
app.post("/api/notifications/:id/send", async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      "SELECT n.*, u.email, u.name FROM notifications n JOIN users u ON n.user_id = u.id WHERE n.id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Notification not found" });
    }

    const notification = rows[0];

    await sendEmail(
      notification.email,
      notification.title,
      `${notification.message}\n\nSent from CareLink Admin Panel.`
    );

    await pool.query("UPDATE notifications SET is_sent = 1 WHERE id = ?", [id]);

    res.json({ success: true, message: "Email sent successfully!" });
  } catch (err) {
    console.error("Failed to send notification email:", err);
    res.status(500).json({ error: "Failed to send email" });
  }
});

// ✅ DELETE NOTIFICATION
app.delete("/api/notifications/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM notifications WHERE id = ?", [id]);
    res.json({ success: true, message: "Notification deleted" });
  } catch (err) {
    console.error("Delete failed:", err);
    res.status(500).json({ error: "Failed to delete" });
  }
});
// API to check if patient is created by admin
app.get('/api/users/:id/check-admin-creation', async (req, res) => {
  const userId = req.params.id;

  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.execute(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    connection.release();

    if (rows.length === 0) {
      return res.json({
        success: false,
        message: 'User not found',
        createdByAdmin: false
      });
    }

    res.json({
      success: true,
      status: rows[0].status,
      // createdByAdmin: rows[0].created_by_admin === 1 
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});


// ১. পেশেন্টদের পেমেন্ট মনিটরিং (অ্যাডমিন প্যানেলের জন্য)
app.get("/api/admin/payments", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.id, u.name as patient_name, p.amount, p.status, p.created_at as date
      FROM payments p
      JOIN users u ON p.patient_id = u.id
      ORDER BY p.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("Admin Payment Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ২. নার্সদের পেমেন্ট ম্যানেজমেন্ট (অ্যাডমিন প্যানেলের জন্য)
app.get("/api/admin/nurse-payments", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT np.id, u.name as nurse_name, np.appointment_id, 
             np.service_amount as service_fee, np.commission_percentage as commission, 
             np.nurse_amount, np.payment_status as status
      FROM nurse_payments np
      JOIN users u ON np.nurse_id = u.id
      ORDER BY np.id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("Nurse Payment Error:", err);
    res.status(500).json({ error: err.message });
  }
});
// ✅ Start Server
setupDatabase().then(async () => {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
});