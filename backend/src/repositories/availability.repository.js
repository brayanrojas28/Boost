const db = require("../config/db");

// Availability slots published by professionals.

const findByIdWithProfessional = async (idAvailability, conn = db, { lock = false } = {}) => {
  const [rows] = await conn.query(
    `SELECT a.idAvailability, a.idProfessional, a.date, a.startTime, a.endTime, a.status,
            p.idUser AS professionalUserId, p.verificationStatus, p.profession
     FROM availability a
     INNER JOIN professional p ON p.idProfessional = a.idProfessional
     WHERE a.idAvailability = ?
     ${lock ? "FOR UPDATE OF a" : ""}`,
    [idAvailability]
  );
  return rows[0] || null;
};

// All slots of a day. Includes the active booking (if any) so the owner can see who booked.
const listByProfessionalAndDate = async (idProfessional, date, conn = db) => {
  const [rows] = await conn.query(
    `SELECT a.idAvailability, a.date, a.startTime, a.endTime, a.status,
            s.idSession, s.service, s.idUser AS clientId, u.fullName AS clientName
     FROM availability a
     LEFT JOIN \`session\` s ON s.idAvailability = a.idAvailability AND s.status = 'booked'
     LEFT JOIN users u ON u.idUser = s.idUser
     WHERE a.idProfessional = ? AND a.date = ?
     ORDER BY a.startTime`,
    [idProfessional, date]
  );
  return rows;
};

// Upcoming days that have slots (with how many are free).
const listUpcomingDays = async (idProfessional, today, nowTime) => {
  const [rows] = await db.query(
    `SELECT a.date, COUNT(*) AS total, SUM(a.status = 'available') AS available
     FROM availability a
     WHERE a.idProfessional = ? AND (a.date > ? OR (a.date = ? AND a.startTime > ?))
     GROUP BY a.date
     ORDER BY a.date
     LIMIT 90`,
    [idProfessional, today, today, nowTime]
  );
  return rows;
};

const insertMany = async (idProfessional, slots, conn = db) => {
  const values = slots.map((slot) => [idProfessional, slot.date, slot.startTime, slot.endTime, "available"]);
  await conn.query("INSERT INTO availability (idProfessional, date, startTime, endTime, status) VALUES ?", [values]);
};

const setStatus = async (idAvailability, status, conn = db) => {
  await conn.query("UPDATE availability SET status = ? WHERE idAvailability = ?", [status, idAvailability]);
};

const hasSessions = async (idAvailability, conn = db) => {
  const [rows] = await conn.query("SELECT 1 FROM `session` WHERE idAvailability = ? LIMIT 1", [idAvailability]);
  return rows.length > 0;
};

const deleteById = async (idAvailability, conn = db) => {
  await conn.query("DELETE FROM availability WHERE idAvailability = ?", [idAvailability]);
};

module.exports = {
  findByIdWithProfessional,
  listByProfessionalAndDate,
  listUpcomingDays,
  insertMany,
  setStatus,
  hasSessions,
  deleteById,
};
