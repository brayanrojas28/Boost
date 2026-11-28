// Formatting helpers and Spanish labels.

export const PROFESSIONS = [
  { value: "psicología", label: "Psicología" },
  { value: "terapia", label: "Terapia" },
  { value: "finanzas", label: "Asesoría financiera" },
  { value: "educativo", label: "Tutoría educativa" },
  { value: "laboral", label: "Asesoría laboral" },
  { value: "coach", label: "Coaching de vida" },
  { value: "otro", label: "Otra profesión" },
];

export const professionLabel = (value) => PROFESSIONS.find((p) => p.value === value)?.label || value || "Profesional";

export const CITIES = ["Medellín", "Bogotá", "Cali", "Barranquilla", "Cartagena", "Bucaramanga", "Pereira", "Manizales", "Otra"];

export const LANGUAGES = ["Español", "Inglés", "Portugués", "Francés"];

export const SOFT_SKILLS = ["Comunicación", "Empatía", "Paciencia", "Liderazgo", "Flexibilidad", "Creatividad"];

export const RESOURCE_CATEGORIES = ["Salud mental", "Finanzas", "Educación", "Desarrollo profesional", "Bienestar", "Otro"];

// "2026-11-27" -> "viernes, 27 de noviembre de 2026"
export const formatDate = (date, options = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) => {
  if (!date) return "";
  const [y, m, d] = String(date).slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CO", options);
};

export const formatShortDate = (date) => formatDate(date, { day: "numeric", month: "short", year: "numeric" });

export const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(String(value).replace(" ", "T"));
  return date.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
};

export const formatTime = (time) => (time ? String(time).slice(0, 5) : "");

export const formatPrice = (value) => {
  const amount = Number(value) || 0;
  if (amount === 0) return "Gratis";
  return amount.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
};

// Local date "YYYY-MM-DD" (today + n days)
export const localDateString = (offsetDays = 0) => {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const isAdult = (birthDate) => {
  if (!birthDate) return false;
  const [y, m, d] = birthDate.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age >= 18 && age <= 110;
};

export const SESSION_STATUS = {
  booked: { label: "Programada", tone: "info" },
  completed: { label: "Realizada", tone: "success" },
  cancelled: { label: "Cancelada", tone: "danger" },
};

export const VERIFICATION_STATUS = {
  verified: { label: "Verificado", tone: "success" },
  pending: { label: "Pendiente de verificación", tone: "warning" },
  rejected: { label: "Rechazado", tone: "danger" },
};

export const CANCELLED_BY = {
  client: "el cliente",
  professional: "el profesional",
  system: "el sistema",
};
