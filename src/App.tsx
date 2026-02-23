import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  Mail, 
  Scissors, 
  Sparkles, 
  CheckCircle2, 
  ChevronRight,
  LayoutDashboard,
  ArrowLeft,
  FileText
} from 'lucide-react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { format, isSameMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface Appointment {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  service: string;
  date: string;
  time: string;
  notes: string;
  createdAt: string;
}

const SERVICES = [
  { id: 'haircut', name: 'Corte de Cabello', price: '$25.000', duration: '45 min' },
  { id: 'manicure', name: 'Manicura Permanente', price: '$15.000', duration: '60 min' },
  { id: 'facial', name: 'Limpieza Facial Profunda', price: '$35.000', duration: '90 min' },
  { id: 'massage', name: 'Masaje Relajante', price: '$40.000', duration: '60 min' },
  { id: 'makeup', name: 'Maquillaje Social', price: '$30.000', duration: '75 min' },
];

const TIME_SLOTS = [
  '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'
];

// URL de tu servidor en Render
const API_BASE_URL = 'https://persefone-booking.onrender.com';

export default function App() {
  const [view, setView] = useState<'booking' | 'dashboard'>('booking');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  
  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    service: '',
    date: new Date(),
    time: '',
    notes: ''
  });

  const [bookedTimes, setBookedTimes] = useState<string[]>([]);

  useEffect(() => {
    const fetchBookedTimes = async () => {
      try {
        const dateStr = format(formData.date, 'yyyy-MM-dd');
        // Cambiado a la URL de Render
        const res = await fetch(`${API_BASE_URL}/api/appointments/booked?date=${dateStr}`);
        if (res.ok) {
          const data = await res.json();
          setBookedTimes(data);
        }
      } catch (error) {
        console.error("Error fetching booked times:", error);
      }
    };

    fetchBookedTimes();
  }, [formData.date]);

  useEffect(() => {
    if (view === 'dashboard' && isLoggedIn) {
      fetchAppointments();
    }
  }, [view, isLoggedIn]);

  const fetchAppointments = async () => {
    try {
      const auth = btoa(`${loginData.username}:${loginData.password}`);
      // Cambiado a la URL de Render
      const res = await fetch(`${API_BASE_URL}/api/appointments`, {
        headers: {
          'Authorization': `Basic ${auth}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setAppointments(data);
      } else {
        setIsLoggedIn(false);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      // Cambiado a la URL de Render
      const res = await fetch(`${API_BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData)
      });
      if (res.ok) {
        setIsLoggedIn(true);
      } else {
        setLoginError('Usuario o contraseña incorrectos');
      }
    } catch (error) {
      setLoginError('Error al conectar con el servidor');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // Cambiado a la URL de Render
      const res = await fetch(`${API_BASE_URL}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          date: format(formData.date, 'yyyy-MM-dd')
        })
      });
      if (res.ok) {
        setSuccess(true);
        setStep(4);
      } else {
        const text = await res.text();
        try {
          const data = JSON.parse(text);
          setError(data.error || 'Error al procesar la reserva. Por favor intenta de nuevo.');
        } catch (e) {
          setError(text || 'Error del servidor (sin respuesta JSON).');
        }
      }
    } catch (error) {
      console.error("Error submitting appointment:", error);
      setError('No se pudo conectar con el servidor. Revisa tu conexión.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      service: '',
      date: new Date(),
      time: '',
      notes: ''
    });
    setStep(1);
    setSuccess(false);
    setError('');
  };

  return (
    <div className="min-h-screen bg-rosarian selection:bg-primary/20">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-black/5">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer" 
            onClick={() => { setView('booking'); resetForm(); }}
          >
            <Sparkles className="w-6 h-6 text-primary" />
            <span className="serif text-2xl font-semibold tracking-tight text-primary uppercase">PERSEFONE</span>
          </div>
          <button 
            onClick={() => setView(view === 'booking' ? 'dashboard' : 'booking')}
            className="flex items-center gap-2 text-sm font-medium text-primary hover:opacity-70 transition-opacity"
          >
            {view === 'booking' ? (
              <><LayoutDashboard className="w-4 h-4" /> Dashboard</>
            ) : (
              <><ArrowLeft className="w-4 h-4" /> Volver a Reservas</>
            )}
          </button>
        </div>
      </nav>

      <main className="pt-24 pb-12 px-6 max-w-5xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'booking' ? (
            <motion.div
              key="booking"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="text-center mb-12">
                <h1 className="serif text-5xl md:text-6xl mb-4">Reserva tu Momento</h1>
                <p className="text-stone-500 max-w-md mx-auto">
                  Selecciona el servicio y la hora que mejor se adapte a ti. Nos encargaremos del resto.
                </p>
              </div>

              {/* Progress Bar */}
              <div className="flex justify-between mb-12 relative">
                <div className="absolute top-1/2 left-0 w-full h-px bg-stone-200 -z-10" />
                {[1, 2, 3].map((i) => (
                  <div 
                    key={i}
                    className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors border",
                      step >= i ? "bg-olive text-white border-olive" : "bg-white text-stone-400 border-stone-200"
                    )}
                  >
                    {i}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="bg-white rounded-[32px] p-8 md:p-12 shadow-xl shadow-stone-200/50 border border-black/5">
                {step === 1 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <h2 className="serif text-3xl mb-6">¿Qué servicio buscas?</h2>
                    <div className="grid gap-4">
                      {SERVICES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, service: s.name });
                            setStep(2);
                          }}
                          className={cn(
                            "flex items-center justify-between p-6 rounded-2xl border transition-all text-left group",
                            formData.service === s.name 
                              ? "border-olive bg-olive/5" 
                              : "border-stone-100 hover:border-olive/30 hover:bg-stone-50"
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center group-hover:bg-white transition-colors">
                              <Scissors className="w-5 h-5 text-olive" />
                            </div>
                            <div>
                              <p className="font-medium text-stone-900">{s.name}</p>
                              <p className="text-sm text-stone-500">{s.duration}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-olive">{s.price}</p>
                            <ChevronRight className="w-4 h-4 text-stone-300 ml-auto mt-1" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    <div className="flex items-center gap-4 mb-6">
                      <button 
                        type="button" 
                        onClick={() => setStep(1)}
                        className="p-2 hover:bg-stone-100 rounded-full transition-colors"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <h2 className="serif text-3xl">Fecha y Hora</h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <label className="text-sm font-semibold uppercase tracking-wider text-stone-400">Selecciona el día</label>
                        <DatePicker
                          selected={formData.date}
                          onChange={(date) => setFormData({ ...formData, date: date || new Date() })}
                          inline
                          minDate={new Date()}
                          locale={es}
                        />
                      </div>
                      <div className="space-y-4">
                        <label className="text-sm font-semibold uppercase tracking-wider text-stone-400">Horas disponibles</label>
                        <div className="grid grid-cols-2 gap-3">
                          {TIME_SLOTS.map((t) => {
                            const isBooked = bookedTimes.includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                disabled={isBooked}
                                onClick={() => setFormData({ ...formData, time: t })}
                                className={cn(
                                  "py-3 px-4 rounded-xl border text-sm font-medium transition-all",
                                  formData.time === t 
                                    ? "bg-olive text-white border-olive" 
                                    : isBooked
                                      ? "bg-stone-50 text-stone-300 border-stone-100 cursor-not-allowed opacity-50"
                                      : "border-stone-100 hover:border-olive/30"
                                )}
                              >
                                {t}
                                {isBooked && <span className="block text-[10px] uppercase mt-1">Ocupado</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!formData.time}
                      onClick={() => setStep(3)}
                      className="w-full py-4 bg-olive text-white rounded-full font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                    >
                      Continuar
                    </button>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    <div className="flex items-center gap-4 mb-6">
                      <button 
                        type="button" 
                        onClick={() => setStep(2)}
                        className="p-2 hover:bg-stone-100 rounded-full transition-colors"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <h2 className="serif text-3xl">Tus Datos</h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-stone-400 flex items-center gap-2">
                          <User className="w-3 h-3" /> Nombre
                        </label>
                        <input
                          required
                          type="text"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-stone-100 focus:border-olive focus:ring-1 focus:ring-olive outline-none transition-all"
                          placeholder="Ej: María"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-stone-400 flex items-center gap-2">
                          <User className="w-3 h-3" /> Apellido
                        </label>
                        <input
                          required
                          type="text"
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-stone-100 focus:border-olive focus:ring-1 focus:ring-olive outline-none transition-all"
                          placeholder="Ej: González"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-stone-400 flex items-center gap-2">
                          <Phone className="w-3 h-3" /> Teléfono
                        </label>
                        <input
                          required
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-stone-100 focus:border-olive focus:ring-1 focus:ring-olive outline-none transition-all"
                          placeholder="+56 9 1234 5678"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-stone-400 flex items-center gap-2">
                          <Mail className="w-3 h-3" /> Email
                        </label>
                        <input
                          required
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-stone-100 focus:border-olive focus:ring-1 focus:ring-olive outline-none transition-all"
                          placeholder="maria@ejemplo.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Notas adicionales (opcional)</label>
                      <textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-stone-100 focus:border-olive focus:ring-1 focus:ring-olive outline-none transition-all h-24 resize-none"
                        placeholder="Cuéntanos si tienes alguna preferencia..."
                      />
                    </div>

                    <div className="p-6 bg-stone-50 rounded-2xl border border-stone-100 space-y-2">
                      <h3 className="font-semibold text-stone-900">Resumen de Reserva</h3>
                      <div className="flex justify-between text-sm">
                        <span className="text-stone-500">Servicio:</span>
                        <span className="font-medium">{formData.service}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-stone-500">Fecha:</span>
                        <span className="font-medium">{format(formData.date, 'PPP', { locale: es })}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-stone-500">Hora:</span>
                        <span className="font-medium">{formData.time}</span>
                      </div>
                    </div>
                    
                    {error && (
                      <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm text-center font-medium">
                        {error}
                      </div>
                    )}
                    
                    <button
                      type="submit"
                      disabled={loading || !formData.firstName || !formData.lastName || !formData.phone || !formData.email}
                      className="w-full py-4 bg-olive text-white rounded-full font-medium disabled:opacity-50 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                    >
                      {loading ? "Procesando..." : "Confirmar Reserva"}
                    </button>
                  </motion.div>
                )}

                {step === 4 && success && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center py-12 space-y-6"
                  >
                    <div className="w-20 h-20 bg-olive/10 rounded-full flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-10 h-10 text-olive" />
                    </div>
                    <h2 className="serif text-4xl">¡{formData.service} Confirmado!</h2>
                    <p className="text-stone-500 max-w-sm mx-auto">
                      Hemos enviado un correo de confirmación a <strong>{formData.email}</strong>. Te esperamos el {format(formData.date, 'PPP', { locale: es })} a las <strong>{formData.time}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-8 py-3 border border-olive text-olive rounded-full font-medium hover:bg-olive hover:text-white transition-all"
                    >
                      Hacer otra reserva
                    </button>
                  </motion.div>
                )}
              </form>
            </motion.div>
          ) : !isLoggedIn ? (
            <motion.div
              key="login"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white rounded-[32px] p-10 shadow-xl border border-black/5">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-olive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <LayoutDashboard className="w-8 h-8 text-olive" />
                  </div>
                  <h2 className="serif text-3xl">Acceso Admin</h2>
                  <p className="text-stone-500 text-sm mt-2">Ingresa tus credenciales para ver el reporte</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Usuario</label>
                    <input
                      required
                      type="text"
                      value={loginData.username}
                      onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-100 focus:border-olive outline-none transition-all"
                      placeholder="admin"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Contraseña</label>
                    <input
                      required
                      type="password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-100 focus:border-olive outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>

                  {loginError && (
                    <p className="text-red-500 text-xs text-center font-medium">{loginError}</p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-4 bg-olive text-white rounded-full font-medium hover:opacity-90 transition-opacity"
                  >
                    Entrar al Dashboard
                  </button>
                </form>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="serif text-5xl mb-2">Reporte de Citas</h1>
                  <p className="text-stone-500">Gestiona y revisa las reservas del mes.</p>
                </div>
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-black/5 shadow-sm">
                  <Calendar className="w-4 h-4 text-olive" />
                  <span className="font-medium">{format(new Date(), 'MMMM yyyy', { locale: es })}</span>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-1">Total Mes</p>
                  <p className="text-4xl font-light serif text-olive">
                    {appointments.filter(a => isSameMonth(new Date(a.date), new Date())).length}
                  </p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-1">Hoy</p>
                  <p className="text-4xl font-light serif text-olive">
                    {appointments.filter(a => a.date === format(new Date(), 'yyyy-MM-dd')).length}
                  </p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-1">Próximas</p>
                  <p className="text-4xl font-light serif text-olive">
                    {appointments.filter(a => new Date(a.date) >= new Date()).length}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-[32px] overflow-hidden border border-black/5 shadow-xl shadow-stone-200/50">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-stone-50 border-bottom border-stone-100">
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-stone-400">Cliente</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-stone-400">Servicio</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-stone-400">Fecha</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-stone-400">Hora</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-stone-400">Contacto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {appointments.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-stone-400 italic">
                            No hay citas registradas aún.
                          </td>
                        </tr>
                      ) : (
                        appointments.map((a) => (
                          <tr key={a.id} className="hover:bg-stone-50/50 transition-colors group">
                            <td className="px-6 py-4">
                              <p className="font-medium text-stone-900">{a.firstName} {a.lastName}</p>
                              {a.notes && <p className="text-xs text-stone-400 truncate max-w-[150px]">{a.notes}</p>}
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-3 py-1 bg-olive/5 text-olive text-xs font-medium rounded-full border border-olive/10">
                                {a.service}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-stone-600">
                              {format(new Date(a.date + 'T00:00:00'), 'dd MMM yyyy', { locale: es })}
                            </td>
                            <td className="px-6 py-4 text-sm font-medium text-stone-900">
                              {a.time}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1">
                                <a href={`tel:${a.phone}`} className="text-xs text-stone-500 hover:text-olive flex items-center gap-1">
                                  <Phone className="w-3 h-3" /> {a.phone}
                                </a>
                                <a href={`mailto:${a.email}`} className="text-xs text-stone-500 hover:text-olive flex items-center gap-1">
                                  <Mail className="w-3 h-3" /> {a.email}
                                </a>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end">
                <button 
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-6 py-3 bg-white border border-stone-200 rounded-full text-sm font-medium hover:bg-stone-50 transition-colors"
                >
                  <FileText className="w-4 h-4" /> Imprimir Reporte
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="py-12 border-t border-black/5 text-center">
        <p className="text-stone-400 text-sm">© 2026 PERSEFONE Beauty Studio. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}