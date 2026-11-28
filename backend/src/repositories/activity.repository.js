const db = require("../config/db");

// Activities (tasks) assigned by a professional to a client.

const SELECT_DETAIL = `
  SELECT a.idActivity, a.idSession, a.idProfessional, a.idUser, a.title, a.description, a.dueDate,
         a.status, a.completedAt, a.createdAt,
         uc.fullName AS clientName,
         p.idUser AS professionalUserId, up.fullName AS professionalName
  FROM activity a
  INNER JOIN professional p ON p.idProfessional = a.idProfessional
  INNER JOIN users up ON up.idUser = p.idUser
  INNER JOIN users uc ON uc.idUser = a.idUser
`;

// Pending first, then by due date (those without date last), newest first.
const ORDER = "ORDER BY (a.status = 'done'), (a.dueDate IS NULL), a.dueDate, a.createdAt DESC";

const create = async ({ idSession, idProfessional, idUser, title, description, dueDate }, conn = db) => {
  const [result] = await conn.query(
    "INSERT INTO activity (idSession, idProfessional, idUser, title, description, dueDate) VALUES (?, ?, ?, ?, ?, ?)",
    [idSession || null, idProfessional, idUser, title, description || null, dueDate || null]
  );
  return result.insertId;
};

const findById = async (idActivity) => {
  const [rows] = await db.query(`${SELECT_DETAIL} WHERE a.idActivity = ?`, [idActivity]);
  return rows[0] || null;
};

// owner = { idUser } (client) or { idProfessional }
const listByOwner = async (owner, status) => {
  const where = [];
  const params = [];
  if (owner.idProfessional) {
    where.push("a.idProfessional = ?");
    params.push(owner.idProfessional);
  } else {
    where.push("a.idUser = ?");
    params.push(owner.idUser);
  }
  if (status) {
    where.push("a.status = ?");
    params.push(status);
  }
  const [rows] = await db.query(`${SELECT_DETAIL} WHERE ${where.join(" AND ")} ${ORDER}`, params);
  return rows;
};

const update = async (idActivity, { title, description, dueDate }) => {
  await db.query("UPDATE activity SET title = ?, description = ?, dueDate = ? WHERE idActivity = ?", [
    title,
    description || null,
    dueDate || null,
    idActivity,
  ]);
};

const setStatus = async (idActivity, status) => {
  await db.query("UPDATE activity SET status = ?, completedAt = IF(? = 'done', NOW(), NULL) WHERE idActivity = ?", [
    status,
    status,
    idActivity,
  ]);
};

const remove = async (idActivity) => {
  await db.query("DELETE FROM activity WHERE idActivity = ?", [idActivity]);
};

module.exports = { create, findById, listByOwner, update, setStatus, remove };
