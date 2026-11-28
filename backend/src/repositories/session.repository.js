const db = require("../config/db");

// Sessions (appointments). A session is never deleted: it is cancelled.

const create = async ({ idUser, idProfessional, idAvailability, service }, conn = db) => {
  const [result] = await conn.query(
    "INSERT INTO `session` (idUser, idProfessional, idAvailability, service, status) VALUES (?, ?, ?, ?, 'booked')",
    [idUser, idProfessional, idAvailability, service || null]
  );
  return result.insertId;
};

const findById = async (idSession, conn = db, { lock = false } = {}) => {
  const [rows] = await conn.query(
    `SELECT s.idSession, s.idUser, s.idProfessional, s.idAvailability, s.service, s.status, s.cancelledBy,
            a.date, a.startTime, a.endTime, p.idUser AS professionalUserId
     FROM \`session\` s
     INNER JOIN availability a ON a.idAvailability = s.idAvailability
     INNER JOIN professional p ON p.idProfessional = s.idProfessional
     WHERE s.idSession = ?
     ${lock ? "FOR UPDATE OF s" : ""}`,
    [idSession]
  );
  return rows[0] || null;
};

const SELECT_DETAIL = `
  SELECT s.idSession, s.idUser, s.idProfessional, s.idAvailability, s.service, s.status, s.cancelledBy, s.createdAt,
         a.date, a.startTime, a.endTime,
         uc.fullName AS clientName, uc.email AS clientEmail,
         p.idUser AS professionalUserId, p.profession,
         up.fullName AS professionalName, up.profileImage AS professionalImage
  FROM \`session\` s
  INNER JOIN availability a ON a.idAvailability = s.idAvailability
  INNER JOIN professional p ON p.idProfessional = s.idProfessional
  INNER JOIN users up ON up.idUser = p.idUser
  INNER JOIN users uc ON uc.idUser = s.idUser
`;

const findDetailById = async (idSession, conn = db) => {
  const [rows] = await conn.query(`${SELECT_DETAIL} WHERE s.idSession = ?`, [idSession]);
  return rows[0] || null;
};

// owner = { idUser } for clients or { idProfessional } for professionals
const listByOwner = async (owner, status) => {
  const where = [];
  const params = [];
  if (owner.idProfessional) {
    where.push("s.idProfessional = ?");
    params.push(owner.idProfessional);
  } else {
    where.push("s.idUser = ?");
    params.push(owner.idUser);
  }
  if (status) {
    where.push("s.status = ?");
    params.push(status);
  }
  const [rows] = await db.query(
    `${SELECT_DETAIL} WHERE ${where.join(" AND ")} ORDER BY a.date, a.startTime`,
    params
  );
  return rows;
};

const changeSlot = async (idSession, idAvailability, conn = db) => {
  await conn.query("UPDATE `session` SET idAvailability = ? WHERE idSession = ?", [idAvailability, idSession]);
};

const setStatus = async (idSession, status, cancelledBy = null, conn = db) => {
  await conn.query("UPDATE `session` SET status = ?, cancelledBy = ? WHERE idSession = ?", [
    status,
    cancelledBy,
    idSession,
  ]);
};

// Clients that have (or had) a non-cancelled session with the professional.
const listClientsOfProfessional = async (idProfessional) => {
  const [rows] = await db.query(
    `SELECT DISTINCT u.idUser, u.fullName, u.email
     FROM \`session\` s
     INNER JOIN users u ON u.idUser = s.idUser
     WHERE s.idProfessional = ? AND s.status IN ('booked', 'completed')
     ORDER BY u.fullName`,
    [idProfessional]
  );
  return rows;
};

const hasRelation = async (idProfessional, idUser) => {
  const [rows] = await db.query(
    "SELECT 1 FROM `session` WHERE idProfessional = ? AND idUser = ? AND status IN ('booked', 'completed') LIMIT 1",
    [idProfessional, idUser]
  );
  return rows.length > 0;
};

const belongsToPair = async (idSession, idProfessional, idUser) => {
  const [rows] = await db.query(
    "SELECT 1 FROM `session` WHERE idSession = ? AND idProfessional = ? AND idUser = ? LIMIT 1",
    [idSession, idProfessional, idUser]
  );
  return rows.length > 0;
};

module.exports = {
  create,
  findById,
  findDetailById,
  listByOwner,
  changeSlot,
  setStatus,
  listClientsOfProfessional,
  hasRelation,
  belongsToPair,
};
