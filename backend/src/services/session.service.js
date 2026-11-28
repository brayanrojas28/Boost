const availabilityRepo = require("../repositories/availability.repository");
const sessionRepo = require("../repositories/session.repository");
const professionalRepo = require("../repositories/professional.repository");
const logRepo = require("../repositories/log.repository");
const { withTransaction } = require("../utils/transaction");
const { toSession } = require("../utils/mappers");
const { isPast, toHHmm } = require("../utils/dates");
const { badRequest, forbidden, notFound, conflict } = require("../utils/AppError");

const slotInfo = (slot) => ({
  date: String(slot.date).slice(0, 10),
  startTime: toHHmm(slot.startTime),
  endTime: toHHmm(slot.endTime),
});

const isParty = (session, user) => session.idUser === user.idUser || session.professionalUserId === user.idUser;

// Books a free slot for the authenticated client. The slot row is locked (FOR UPDATE) and the
// UNIQUE index on session.activeAvailability is a second guard against double booking.
const book = async (user, { idAvailability, service }) => {
  const idSession = await withTransaction(async (conn) => {
    const slot = await availabilityRepo.findByIdWithProfessional(idAvailability, conn, { lock: true });
    if (!slot) throw notFound("El horario seleccionado no existe.");
    if (slot.professionalUserId === user.idUser) throw badRequest("No puedes agendar una cita contigo mismo.");
    if (slot.verificationStatus !== "verified") {
      throw forbidden("Este profesional aún no ha sido verificado, por eso no se pueden reservar citas con él.");
    }
    if (slot.status !== "available") throw conflict("El horario seleccionado ya no está disponible.");
    if (isPast(String(slot.date).slice(0, 10), slot.startTime)) {
      throw badRequest("No puedes reservar un horario que ya pasó.");
    }

    const id = await sessionRepo.create(
      { idUser: user.idUser, idProfessional: slot.idProfessional, idAvailability, service: service || slot.profession },
      conn
    );
    await availabilityRepo.setStatus(idAvailability, "booked", conn);
    const detail = await sessionRepo.findDetailById(id, conn);
    await logRepo.add(
      {
        idSession: id,
        idProfessional: slot.idProfessional,
        actorUserId: user.idUser,
        action: "booked",
        detail: {
          service: detail.service,
          clientName: detail.clientName,
          professionalName: detail.professionalName,
          ...slotInfo(slot),
        },
      },
      conn
    );
    return id;
  });
  return toSession(await sessionRepo.findDetailById(idSession));
};

// Moves a booked session to another free slot of the same professional.
const reschedule = async (user, idSession, { idAvailability: newSlotId }) => {
  await withTransaction(async (conn) => {
    const session = await sessionRepo.findById(idSession, conn, { lock: true });
    if (!session) throw notFound("La cita no existe.");
    if (!isParty(session, user)) throw forbidden("No tienes permiso para modificar esta cita.");
    if (session.status !== "booked") throw conflict("Solo se pueden reprogramar citas programadas.");
    if (isPast(String(session.date).slice(0, 10), session.startTime)) {
      throw badRequest("No puedes reprogramar una cita que ya comenzó o pasó.");
    }
    if (newSlotId === session.idAvailability) throw badRequest("Elige un horario distinto al actual.");

    // Lock both slots in ascending id order to avoid deadlocks.
    const [firstId, secondId] = [session.idAvailability, newSlotId].sort((a, b) => a - b);
    await availabilityRepo.findByIdWithProfessional(firstId, conn, { lock: true });
    await availabilityRepo.findByIdWithProfessional(secondId, conn, { lock: true });
    const newSlot = await availabilityRepo.findByIdWithProfessional(newSlotId, conn);

    if (!newSlot) throw notFound("El nuevo horario no existe.");
    if (newSlot.idProfessional !== session.idProfessional) {
      throw badRequest("El nuevo horario debe ser del mismo profesional.");
    }
    if (newSlot.status !== "available") throw conflict("El nuevo horario ya no está disponible.");
    if (isPast(String(newSlot.date).slice(0, 10), newSlot.startTime)) {
      throw badRequest("No puedes reprogramar a un horario que ya pasó.");
    }

    await sessionRepo.changeSlot(idSession, newSlotId, conn);
    await availabilityRepo.setStatus(session.idAvailability, "available", conn);
    await availabilityRepo.setStatus(newSlotId, "booked", conn);
    await logRepo.add(
      {
        idSession,
        idProfessional: session.idProfessional,
        actorUserId: user.idUser,
        action: "rescheduled",
        detail: { service: session.service, from: slotInfo(session), to: slotInfo(newSlot) },
      },
      conn
    );
  });
  return toSession(await sessionRepo.findDetailById(idSession));
};

// Cancels a session (never deleted) and frees the slot.
const cancel = async (user, idSession) => {
  await withTransaction(async (conn) => {
    const session = await sessionRepo.findById(idSession, conn, { lock: true });
    if (!session) throw notFound("La cita no existe.");
    if (!isParty(session, user)) throw forbidden("No tienes permiso para cancelar esta cita.");
    if (session.status !== "booked") throw conflict("Solo se pueden cancelar citas programadas.");
    if (isPast(String(session.date).slice(0, 10), session.startTime)) {
      throw badRequest("No puedes cancelar una cita que ya comenzó o pasó.");
    }

    const cancelledBy = session.professionalUserId === user.idUser ? "professional" : "client";
    await sessionRepo.setStatus(idSession, "cancelled", cancelledBy, conn);
    await availabilityRepo.setStatus(session.idAvailability, "available", conn);
    await logRepo.add(
      {
        idSession,
        idProfessional: session.idProfessional,
        actorUserId: user.idUser,
        action: "cancelled",
        detail: { service: session.service, cancelledBy, ...slotInfo(session) },
      },
      conn
    );
  });
  return toSession(await sessionRepo.findDetailById(idSession));
};

// The professional marks a session as held (only once it has started).
const complete = async (user, idSession) => {
  await withTransaction(async (conn) => {
    const session = await sessionRepo.findById(idSession, conn, { lock: true });
    if (!session) throw notFound("La cita no existe.");
    if (session.professionalUserId !== user.idUser) {
      throw forbidden("Solo el profesional de la cita puede marcarla como realizada.");
    }
    if (session.status !== "booked") throw conflict("Solo se pueden marcar como realizadas las citas programadas.");
    if (!isPast(String(session.date).slice(0, 10), session.startTime)) {
      throw badRequest("Solo puedes marcar como realizada una cita que ya comenzó.");
    }
    await sessionRepo.setStatus(idSession, "completed", null, conn);
    await logRepo.add(
      {
        idSession,
        idProfessional: session.idProfessional,
        actorUserId: user.idUser,
        action: "completed",
        detail: { service: session.service, ...slotInfo(session) },
      },
      conn
    );
  });
  return toSession(await sessionRepo.findDetailById(idSession));
};

// Appointments of the authenticated client or professional.
const listMine = async (user, { status } = {}) => {
  let owner = { idUser: user.idUser };
  if (user.role === "professional") {
    const professional = await professionalRepo.findByUserId(user.idUser);
    if (!professional) return [];
    owner = { idProfessional: professional.idProfessional };
  }
  const rows = await sessionRepo.listByOwner(owner, status);
  return rows.map(toSession);
};

module.exports = { book, reschedule, cancel, complete, listMine };
