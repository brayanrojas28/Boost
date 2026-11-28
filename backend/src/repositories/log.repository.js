const db = require("../config/db");

// Audit trail: who did what (booked, rescheduled, cancelled, credentials...).

const add = async ({ idSession = null, idProfessional = null, actorUserId = null, action, detail = null }, conn = db) => {
  await conn.query(
    "INSERT INTO activity_log (idSession, idProfessional, actorUserId, action, detail) VALUES (?, ?, ?, ?, ?)",
    [idSession, idProfessional, actorUserId, action, detail ? JSON.stringify(detail) : null]
  );
};

const list = async ({ idProfessional, action, limit = 50, offset = 0 } = {}) => {
  const where = [];
  const params = [];
  if (idProfessional) {
    where.push("l.idProfessional = ?");
    params.push(idProfessional);
  }
  if (action) {
    where.push("l.action = ?");
    params.push(action);
  }
  const [rows] = await db.query(
    `SELECT l.idLog, l.idSession, l.idProfessional, l.actorUserId, l.action, l.detail, l.createdAt,
            u.fullName AS actorName, u.role AS actorRole
     FROM activity_log l
     LEFT JOIN users u ON u.idUser = l.actorUserId
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY l.createdAt DESC, l.idLog DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return rows;
};

module.exports = { add, list };
