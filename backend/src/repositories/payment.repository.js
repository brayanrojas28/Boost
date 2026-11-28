const db = require("../config/db");

// SIMULATED payments (demo mode). No card data is ever received or stored.

const create = async ({ idUser, idResource = null, idSession = null, amount, reference }, conn = db) => {
  const [result] = await conn.query(
    "INSERT INTO payment (idUser, idResource, idSession, amount, status, mode, reference) VALUES (?, ?, ?, ?, 'approved', 'demo', ?)",
    [idUser, idResource, idSession, amount, reference]
  );
  return result.insertId;
};

const findById = async (idPayment, conn = db) => {
  const [rows] = await conn.query(
    `SELECT pay.idPayment, pay.idResource, pay.amount, pay.currency, pay.status, pay.mode, pay.reference, pay.createdAt,
            r.title AS resourceTitle
     FROM payment pay
     LEFT JOIN digitalresource r ON r.idResource = pay.idResource
     WHERE pay.idPayment = ?`,
    [idPayment]
  );
  return rows[0] || null;
};

const listByUser = async (idUser) => {
  const [rows] = await db.query(
    `SELECT pay.idPayment, pay.idResource, pay.amount, pay.currency, pay.status, pay.mode, pay.reference, pay.createdAt,
            r.title AS resourceTitle
     FROM payment pay
     LEFT JOIN digitalresource r ON r.idResource = pay.idResource
     WHERE pay.idUser = ?
     ORDER BY pay.createdAt DESC, pay.idPayment DESC`,
    [idUser]
  );
  return rows;
};

module.exports = { create, findById, listByUser };
