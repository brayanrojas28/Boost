const availabilityRepo = require("../repositories/availability.repository");
const professionalRepo = require("../repositories/professional.repository");
const { withTransaction } = require("../utils/transaction");
const { toSlot } = require("../utils/mappers");
const { todayString, nowTimeString, isPast, toMinutes, fromMinutes, toHHmm } = require("../utils/dates");
const { badRequest, forbidden, notFound, conflict } = require("../utils/AppError");

const MAX_SLOTS_PER_REQUEST = 16;

// The professional (by user id) that owns the availability being managed.
const requireOwnProfessional = async (user) => {
  const professional = await professionalRepo.findByUserId(user.idUser);
  if (!professional) throw forbidden("Solo los profesionales pueden gestionar su disponibilidad.");
  return professional;
};

// Professional (by user id) whose agenda is being consulted. Rejected profiles are hidden.
const findViewedProfessional = async (professionalUserId, requester) => {
  const professional = await professionalRepo.findByUserId(professionalUserId);
  const isOwner = Boolean(requester && requester.idUser === professionalUserId);
  if (!professional || (professional.verificationStatus === "rejected" && !isOwner)) {
    throw notFound("Profesional no encontrado.");
  }
  return { professional, isOwner };
};

// Creates consecutive slots (slotMinutes each) between startTime and endTime.
const createSlots = async (user, { date, startTime, endTime, slotMinutes }) => {
  const professional = await requireOwnProfessional(user);
  if (professional.verificationStatus !== "verified") {
    throw forbidden("Podrás publicar tu disponibilidad cuando un administrador verifique tu credencial profesional.");
  }
  if (isPast(date, startTime)) throw badRequest("No puedes publicar horarios en el pasado.");

  const slots = [];
  for (let start = toMinutes(startTime); start + slotMinutes <= toMinutes(endTime); start += slotMinutes) {
    slots.push({ date, startTime: fromMinutes(start), endTime: fromMinutes(start + slotMinutes) });
  }
  if (slots.length === 0) {
    throw badRequest("El rango de horas es menor que la duración de una sesión.");
  }
  if (slots.length > MAX_SLOTS_PER_REQUEST) {
    throw badRequest(`Puedes crear máximo ${MAX_SLOTS_PER_REQUEST} horarios a la vez.`);
  }

  return withTransaction(async (conn) => {
    const existing = await availabilityRepo.listByProfessionalAndDate(professional.idProfessional, date, conn);
    const overlaps = slots.some((slot) =>
      existing.some(
        (other) =>
          toMinutes(slot.startTime) < toMinutes(other.endTime) && toMinutes(slot.endTime) > toMinutes(other.startTime)
      )
    );
    if (overlaps) throw conflict("Ya tienes horarios publicados que se cruzan con ese rango.");
    await availabilityRepo.insertMany(professional.idProfessional, slots, conn);

    // Return the stored slots (with id and status) so the client can manage them right away.
    const created = new Set(slots.map((slot) => slot.startTime));
    const saved = await availabilityRepo.listByProfessionalAndDate(professional.idProfessional, date, conn);
    return saved.filter((row) => created.has(toHHmm(row.startTime))).map((row) => toSlot(row));
  });
};

// Slots of one day. Public: only bookable (free and in the future). Owner: everything, with bookings.
const listByDate = async ({ professional: professionalUserId, date }, requester) => {
  const { professional, isOwner } = await findViewedProfessional(professionalUserId, requester);
  const rows = await availabilityRepo.listByProfessionalAndDate(professional.idProfessional, date);
  if (isOwner) return rows.map((row) => toSlot(row, { includeBooking: true }));
  if (professional.verificationStatus !== "verified") return [];
  return rows
    .filter((row) => row.status === "available" && !isPast(String(row.date).slice(0, 10), row.startTime))
    .map((row) => toSlot(row));
};

// Upcoming days with slots. Public: only days with free slots.
const listDays = async ({ professional: professionalUserId }, requester) => {
  const { professional, isOwner } = await findViewedProfessional(professionalUserId, requester);
  if (!isOwner && professional.verificationStatus !== "verified") return [];
  const rows = await availabilityRepo.listUpcomingDays(professional.idProfessional, todayString(), nowTimeString());
  return rows
    .map((row) => ({ date: String(row.date).slice(0, 10), total: Number(row.total), available: Number(row.available) }))
    .filter((day) => isOwner || day.available > 0);
};

const loadOwnedSlot = async (user, idAvailability) => {
  const slot = await availabilityRepo.findByIdWithProfessional(idAvailability);
  if (!slot) throw notFound("El horario no existe.");
  if (slot.professionalUserId !== user.idUser) throw forbidden("Este horario no te pertenece.");
  return slot;
};

// Deletes a slot. If it already has appointment history it is blocked instead (history is kept).
const removeSlot = async (user, idAvailability) => {
  const slot = await loadOwnedSlot(user, idAvailability);
  if (slot.status === "booked") {
    throw conflict("No puedes eliminar un horario con una cita programada. Cancela la cita primero.");
  }
  if (await availabilityRepo.hasSessions(idAvailability)) {
    await availabilityRepo.setStatus(idAvailability, "blocked");
    return { message: "El horario tiene historial de citas, por eso se bloqueó en lugar de eliminarse.", removed: false };
  }
  await availabilityRepo.deleteById(idAvailability);
  return { message: "Horario eliminado.", removed: true };
};

const setSlotStatus = async (user, idAvailability, status) => {
  const slot = await loadOwnedSlot(user, idAvailability);
  if (slot.status === "booked") {
    throw conflict("No puedes cambiar un horario con una cita programada. Cancela la cita primero.");
  }
  await availabilityRepo.setStatus(idAvailability, status);
  return { id: idAvailability, status };
};

module.exports = { createSlots, listByDate, listDays, removeSlot, setSlotStatus, MAX_SLOTS_PER_REQUEST };
