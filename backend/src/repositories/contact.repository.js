const db = require("../config/db");

// Contact messages: to the BOOST team (idProfessional NULL) or to a professional.

const create = async ({ idSender = null, idProfessional = null, name, email, subject, message }) => {
  const [result] = await db.query(
    "INSERT INTO contact_message (idSender, idProfessional, name, email, subject, message) VALUES (?, ?, ?, ?, ?, ?)",
    [idSender, idProfessional, name, email, subject || null, message]
  );
  return result.insertId;
};

// owner = { idProfessional } or { team: true }
const listInbox = async (owner) => {
  const where = owner.team ? "idProfessional IS NULL" : "idProfessional = ?";
  const [rows] = await db.query(
    `SELECT idMessage, name, email, subject, message, status, createdAt
     FROM contact_message
     WHERE ${where}
     ORDER BY (status = 'new') DESC, createdAt DESC
     LIMIT 200`,
    owner.team ? [] : [owner.idProfessional]
  );
  return rows;
};

const findById = async (idMessage) => {
  const [rows] = await db.query("SELECT * FROM contact_message WHERE idMessage = ?", [idMessage]);
  return rows[0] || null;
};

const markRead = async (idMessage) => {
  await db.query("UPDATE contact_message SET status = 'read' WHERE idMessage = ?", [idMessage]);
};

module.exports = { create, listInbox, findById, markRead };
