// Response mappers for scheduling, activities, marketplace, payments and messages.
// Like serializers.js, they only copy explicit fields (never password / reset tokens).

const { toHHmm, isPast } = require("./dates");

const parseJson = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const toSlot = (row, { includeBooking = false } = {}) => {
  const slot = {
    id: row.idAvailability,
    date: String(row.date).slice(0, 10),
    startTime: toHHmm(row.startTime),
    endTime: toHHmm(row.endTime),
    status: row.status,
  };
  if (includeBooking && row.idSession) {
    slot.booking = { idSession: row.idSession, service: row.service || null, clientName: row.clientName };
  }
  return slot;
};

const toSession = (row) => {
  const date = String(row.date).slice(0, 10);
  const startTime = toHHmm(row.startTime);
  const upcoming = row.status === "booked" && !isPast(date, startTime);
  return {
    id: row.idSession,
    status: row.status,
    service: row.service || null,
    date,
    startTime,
    endTime: toHHmm(row.endTime),
    cancelledBy: row.cancelledBy || null,
    createdAt: row.createdAt || null,
    client: { id: row.idUser, fullName: row.clientName, email: row.clientEmail },
    professional: {
      id: row.professionalUserId,
      idProfessional: row.idProfessional,
      fullName: row.professionalName,
      profession: row.profession || null,
      profileImage: row.professionalImage || null,
    },
    canModify: upcoming,
    canComplete: row.status === "booked" && isPast(date, startTime),
  };
};

const toLogEntry = (row) => ({
  id: row.idLog,
  action: row.action,
  createdAt: row.createdAt,
  idSession: row.idSession || null,
  actor: row.actorUserId ? { id: row.actorUserId, fullName: row.actorName, role: row.actorRole } : null,
  detail: parseJson(row.detail),
});

const toActivity = (row) => ({
  id: row.idActivity,
  title: row.title,
  description: row.description || null,
  dueDate: row.dueDate ? String(row.dueDate).slice(0, 10) : null,
  status: row.status,
  completedAt: row.completedAt || null,
  createdAt: row.createdAt,
  idSession: row.idSession || null,
  client: row.clientName ? { id: row.idUser, fullName: row.clientName } : undefined,
  professional: row.professionalName
    ? { id: row.professionalUserId, idProfessional: row.idProfessional, fullName: row.professionalName }
    : undefined,
});

const toResource = (row, { includeUrl = false } = {}) => {
  const resource = {
    id: row.idResource,
    title: row.title,
    description: row.description || null,
    category: row.category,
    price: Number(row.price) || 0,
    isFree: !Number(row.price),
    createdAt: row.createdAt,
    professional: {
      id: row.professionalUserId,
      idProfessional: row.idProfessional,
      fullName: row.professionalName,
      profession: row.profession || null,
      profileImage: row.professionalImage || null,
    },
  };
  if (includeUrl) resource.url = row.url;
  return resource;
};

const toPayment = (row) => ({
  id: row.idPayment,
  reference: row.reference,
  amount: Number(row.amount),
  currency: row.currency,
  status: row.status,
  mode: row.mode,
  createdAt: row.createdAt,
  resource: row.idResource ? { id: row.idResource, title: row.resourceTitle || null } : null,
});

const toMessage = (row) => ({
  id: row.idMessage,
  name: row.name,
  email: row.email,
  subject: row.subject || null,
  message: row.message,
  status: row.status,
  createdAt: row.createdAt,
});

const toAdminProfessional = (row) => ({
  idProfessional: row.idProfessional,
  id: row.idUser,
  fullName: row.fullName,
  email: row.email,
  document: row.userName,
  city: row.city || null,
  profession: row.profession,
  experience: row.experience ?? null,
  professionalLicense: row.professionalLicense,
  verificationStatus: row.verificationStatus,
  verifiedAt: row.verifiedAt || null,
  verifiedByName: row.verifiedByName || null,
  rejectionReason: row.rejectionReason || null,
  createdAt: row.createdAt,
});

module.exports = {
  parseJson,
  toSlot,
  toSession,
  toLogEntry,
  toActivity,
  toResource,
  toPayment,
  toMessage,
  toAdminProfessional,
};
