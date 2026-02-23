import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import nodemailer from "nodemailer";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("appointments.db");

// Initialize database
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
app.use(express.json());

const PORT = 3000;

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'beauty2026';

// Admin check middleware
const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  const expectedAuth = Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString('base64');
  
  if (authHeader === `Basic ${expectedAuth}`) {
    next();
  } else {
    res.status(401).json({ error: "No autorizado" });
  }
};

// API Routes
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: "Credenciales inválidas" });
  }
});

// Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// API Routes
app.get("/api/appointments/booked", (req, res) => {
  const { date } = req.query;
  if (!date) {
    return res.status(400).json({ error: "Fecha requerida" });
  }

  try {
    const booked = db.prepare("SELECT time FROM appointments WHERE date = ?").all(date).map((a: any) => a.time);
    res.json(booked);
  } catch (error) {
    res.status(500).json({ error: "Error al obtener horas ocupadas" });
  }
});

app.post("/api/appointments", async (req, res) => {
  const { firstName, lastName, phone, email, service, date, time, notes } = req.body;

  try {
    // Check if appointment already exists for this date and time
    const existing = db.prepare("SELECT id FROM appointments WHERE date = ? AND time = ?").get(date, time);
    if (existing) {
      return res.status(400).json({ error: "Esta hora ya ha sido reservada por otro cliente. Por favor elige otra." });
    }

    const stmt = db.prepare(`
      INSERT INTO appointments (firstName, lastName, phone, email, service, date, time, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(firstName, lastName, phone, email, service, date, time, notes);

    // 1. Email for the Customer
    const customerMailOptions = {
      from: `"PERSEFONE Beauty Studio" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Confirmación de Cita: ${service} - PERSEFONE`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; border: 1px solid #f0f0f0; border-radius: 20px; max-width: 600px; margin: auto; color: #222023; background-color: #FAEADD;">
          <h2 style="color: #522A6F; border-bottom: 1px solid #F29CB7; padding-bottom: 10px;">¡Tu cita está confirmada!</h2>
          <p>Hola <strong>${firstName}</strong>,</p>
          <p>Gracias por elegir <strong>PERSEFONE Beauty Studio</strong>. Tu reserva ha sido procesada con éxito.</p>
          
          <div style="background-color: #ffffff; padding: 20px; border-radius: 15px; margin: 20px 0; border: 1px solid #F29CB7;">
            <p style="margin: 5px 0;"><strong>Servicio:</strong> ${service}</p>
            <p style="margin: 5px 0;"><strong>Fecha:</strong> ${date}</p>
            <p style="margin: 5px 0;"><strong>Hora:</strong> ${time}</p>
          </div>

          <p>Si necesitas reprogramar o cancelar, por favor contáctanos con al menos 24 horas de anticipación.</p>
          
          <hr style="border: none; border-top: 1px solid #F29CB7; margin: 20px 0;" />
          <p style="text-align: center; font-style: italic; color: #522A6F;">¡Estamos ansiosos por verte!</p>
        </div>
      `,
    };

    // 2. Email for the Business (Admin)
    const adminMailOptions = {
      from: `"Sistema de Reservas PERSEFONE" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER,
      subject: `NUEVA CITA: ${service} - ${firstName} ${lastName}`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #F29CB7; border-radius: 10px; color: #222023; background-color: #ffffff;">
          <h2 style="color: #522A6F;">Nueva Cita Recibida</h2>
          <p>Se ha registrado una nueva reserva a través de la web:</p>
          <hr style="border: 0; border-top: 1px solid #F29CB7;" />
          <p><strong>Cliente:</strong> ${firstName} ${lastName}</p>
          <p><strong>Servicio:</strong> ${service}</p>
          <p><strong>Fecha:</strong> ${date}</p>
          <p><strong>Hora:</strong> ${time}</p>
          <p><strong>Teléfono:</strong> ${phone}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Notas:</strong> ${notes || "Sin notas adicionales"}</p>
          <hr style="border: 0; border-top: 1px solid #F29CB7;" />
          <p style="font-size: 12px; color: #999;">Este es un mensaje automático del sistema de reservas PERSEFONE.</p>
        </div>
      `,
    };

    try {
      if (process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_HOST) {
        // Send both emails
        await Promise.all([
          transporter.sendMail(customerMailOptions),
          transporter.sendMail(adminMailOptions)
        ]);
        console.log("Confirmation emails sent to customer and admin.");
      } else {
        const missing = [];
        if (!process.env.SMTP_HOST) missing.push("SMTP_HOST");
        if (!process.env.SMTP_USER) missing.push("SMTP_USER");
        if (!process.env.SMTP_PASS) missing.push("SMTP_PASS");
        console.warn(`Emails not sent. Missing environment variables: ${missing.join(", ")}`);
      }
    } catch (mailError) {
      console.error("Error sending emails:", mailError);
    }

    res.status(201).json({ id: Number(info.lastInsertRowid) });
  } catch (error) {
    console.error("Database error creating appointment:", error);
    res.status(500).json({ error: "Error al crear la cita en la base de datos" });
  }
});

app.get("/api/appointments", authenticate, (req, res) => {
  try {
    const appointments = db.prepare("SELECT * FROM appointments ORDER BY date ASC, time ASC").all().map((a: any) => ({
      ...a,
      id: Number(a.id)
    }));
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: "Error al obtener las citas" });
  }
});

// Vite middleware for development
if (process.env.NODE_ENV !== "production") {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, "dist")));
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "dist", "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
