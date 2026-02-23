import * as functions from "firebase-functions";
import express from "express";
import * as admin from "firebase-admin";
import nodemailer from "nodemailer";
import cors from "cors";

// Inicializamos Firebase Admin para usar Firestore
admin.initializeApp();
const db = admin.firestore();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// Variables de entorno
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'beauty2026';

// Middleware de autenticación
const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  const expectedAuth = Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString('base64');
  
  if (authHeader === `Basic ${expectedAuth}`) {
    next();
  } else {
    res.status(401).json({ error: "No autorizado" });
  }
};

// Transporter de correo
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Ruta: Login
app.post("/login", (req: any, res: any) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    return res.json({ success: true });
  } else {
    return res.status(401).json({ error: "Credenciales inválidas" });
  }
});

// Ruta: Obtener horas ocupadas
app.get("/appointments/booked", async (req: any, res: any) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: "Fecha requerida" });

  try {
    const snapshot = await db.collection("appointments").where("date", "==", date).get();
    const bookedTimes = snapshot.docs.map(doc => doc.data().time);
    return res.json(bookedTimes);
  } catch (error) {
    return res.status(500).json({ error: "Error al obtener horas ocupadas" });
  }
});

// Ruta: Crear una cita
app.post("/appointments", async (req: any, res: any) => {
  const { firstName, lastName, phone, email, service, date, time, notes } = req.body;

  try {
    const snapshot = await db.collection("appointments")
      .where("date", "==", date)
      .where("time", "==", time)
      .get();

    if (!snapshot.empty) {
      return res.status(400).json({ error: "Esta hora ya ha sido reservada." });
    }

    const newAppointment = {
      firstName, lastName, phone, email, service, date, time, notes,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };
    const docRef = await db.collection("appointments").add(newAppointment);

    const customerMailOptions = {
      from: `"PERSEFONE Beauty Studio" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Confirmación de Cita: ${service} - PERSEFONE`,
      html: `<p>Hola <strong>${firstName}</strong>, tu reserva para ${service} el ${date} a las ${time} ha sido confirmada.</p>`,
    };

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      await transporter.sendMail(customerMailOptions);
    }

    return res.status(201).json({ id: docRef.id });
  } catch (error) {
    return res.status(500).json({ error: "Error al crear la cita" });
  }
});

// Ruta: Obtener todas las citas (Admin)
app.get("/appointments", authenticate, async (req: any, res: any) => {
  try {
    const snapshot = await db.collection("appointments").orderBy("date", "asc").orderBy("time", "asc").get();
    const appointments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return res.json(appointments);
  } catch (error) {
    return res.status(500).json({ error: "Error al obtener las citas" });
  }
});

export const api = functions.https.onRequest(app);