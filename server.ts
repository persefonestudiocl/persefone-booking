import express from "express";
import Database from "better-sqlite3";
import nodemailer from "nodemailer";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import cors from "cors";

// 1. Configuración de Entorno
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 2. Inicializar Base de Datos (SQLite)
const db = new Database("appointments.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    firstName TEXT NOT NULL,
    lastName TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    service TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    notes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const app = express();

// 3. Middlewares Críticos
app.use(cors()); // Permite la conexión desde Firebase
app.use(express.json());

// Puerto dinámico para Render
const PORT = process.env.PORT || 10000;

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'beauty2026';

// 4. Configuración de Correo corregida para Render (Evita IPv6 ENETUNREACH)
const transporter = nodemailer.createTransport({
  // Usamos la IP de Google directamente para forzar IPv4 y evitar errores de red en Render
  host: "74.125.193.108", 
  port: 465, 
  secure: true, 
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS, // Contraseña de 16 letras generada en Google
  },
  // TLS permite que la conexión sea exitosa aunque usemos la IP directa
  tls: {
    rejectUnauthorized: false,
    servername: 'smtp.gmail.com'
  },
  connectionTimeout: 10000, 
});

// Middleware de seguridad para el Dashboard
const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  const expectedAuth = Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString('base64');
  
  if (authHeader === `Basic ${expectedAuth}`) {
    next();
  } else {
    res.status(401).json({ error: "No autorizado" });
  }
};

// --- RUTAS API ---

// Login de Administrador
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: "Credenciales inválidas" });
  }
});

// Consultar horas ocupadas
app.get("/api/appointments/booked", (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: "Fecha requerida" });

  try {
    const booked = db.prepare("SELECT time FROM appointments WHERE date = ?").all(date).map((a: any) => a.time);
    res.json(booked);
  } catch (error) {
    res.status(500).json({ error: "Error al obtener horas" });
  }
});

// Crear nueva cita
app.post("/api/appointments", async (req, res) => {
  const { firstName, lastName, phone, email, service, date, time, notes } = req.body;

  try {
    const existing = db.prepare("SELECT id FROM appointments WHERE date = ? AND time = ?").get(date, time);
    if (existing) {
      return res.status(400).json({ error: "Esta hora ya está ocupada." });
    }

    const stmt = db.prepare(`
      INSERT INTO appointments (firstName, lastName, phone, email, service, date, time, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(firstName, lastName, phone, email, service, date, time, notes);

    // Respuesta inmediata para que la web no se quede "procesando"
    res.status(201).json({ id: Number(info.lastInsertRowid) });

    // Envío de correos en segundo plano
    const mailOptions = {
      from: `"PERSEFONE Beauty Studio" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Confirmación de Cita: ${service}`,
      html: `<div style="font-family: sans-serif; background-color: #FAEADD; padding: 20px; border-radius: 15px;">
               <h2>¡Hola ${firstName}! Cita Confirmada</h2>
               <p>Te esperamos el <strong>${date}</strong> a las <strong>${time}</strong>.</p>
               <p>Lugar: PERSEFONE Beauty Studio</p>
             </div>`
    };

    const adminOptions = {
      from: `"Sistema PERSEFONE" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER,
      subject: `NUEVA CITA: ${firstName} ${lastName}`,
      html: `<h3>Nueva reserva recibida</h3>
             <p><strong>Cliente:</strong> ${firstName} ${lastName}</p>
             <p><strong>Servicio:</strong> ${service}</p>
             <p><strong>Fecha:</strong> ${date} ${time}</p>
             <p><strong>Notas:</strong> ${notes || "Ninguna"}</p>`
    };

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      transporter.sendMail(mailOptions).catch(err => console.error("Error correo cliente:", err));
      transporter.sendMail(adminOptions).catch(err => console.error("Error correo admin:", err));
    }

  } catch (error) {
    console.error("Database Error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Error interno del servidor" });
    }
  }
});

// Listado de citas para el Dashboard
app.get("/api/appointments", authenticate, (req, res) => {
  try {
    const appointments = db.prepare("SELECT * FROM appointments ORDER BY date ASC, time ASC").all();
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: "Error al obtener citas" });
  }
});

// Archivos estáticos para producción
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "dist")));
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "dist", "index.html"));
  });
}

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});