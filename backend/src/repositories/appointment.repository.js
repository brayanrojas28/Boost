const db = require("../config/db");

// Crear una cita
const create = async ({ idProfessional, idClient, date, time }) => {
  const [result] = await db.query(
    "INSERT INTO appointments (idProfessional, idClient, date, time, status) VALUES (?, ?, ?, ?, 'booked')",
    [idProfessional, idClient, date, time]
  );
  return { idAppointment: result.insertId, idProfessional, idClient, date, time, status: 'booked' };
};

// Buscar cita específica activa por profesional, fecha y hora
const findActiveSlot = async (idProfessional, date, time) => {
  const [rows] = await db.query(
    "SELECT * FROM appointments WHERE idProfessional = ? AND date = ? AND time = ? AND status = 'booked'",
    [idProfessional, date, time]
  );
  return rows[0];
};

// Obtener todas las citas activas de un profesional para una fecha específica
const findByProfessionalAndDate = async (idProfessional, date) => {
  const [rows] = await db.query(`
    SELECT a.*, u.fullName AS clientName, u.email AS clientEmail
    FROM appointments a
    INNER JOIN users u ON a.idClient = u.idUser
    WHERE a.idProfessional = ? AND a.date = ? AND a.status = 'booked'
  `, [idProfessional, date]);
  return rows;
};

// Obtener cita por ID
const findById = async (idAppointment) => {
  const [rows] = await db.query(
    "SELECT * FROM appointments WHERE idAppointment = ?",
    [idAppointment]
  );
  return rows[0];
};

// Cancelar/Eliminar una cita por su ID
const deleteById = async (idAppointment) => {
  const [result] = await db.query(
    "DELETE FROM appointments WHERE idAppointment = ?",
    [idAppointment]
  );
  return result;
};

// Obtener todas las citas activas de un cliente (para mostrar en su panel si se desea)
const findByClient = async (idClient) => {
  const [rows] = await db.query(`
    SELECT a.*, u.fullName AS professionalName, u.email AS professionalEmail
    FROM appointments a
    INNER JOIN users u ON a.idProfessional = u.idUser
    WHERE a.idClient = ? AND a.status = 'booked'
    ORDER BY a.date ASC, a.time ASC
  `, [idClient]);
  return rows;
};

// Obtener todas las citas activas de un profesional
const findByProfessional = async (idProfessional) => {
  const [rows] = await db.query(`
    SELECT a.*, u.fullName AS clientName, u.email AS clientEmail
    FROM appointments a
    INNER JOIN users u ON a.idClient = u.idUser
    WHERE a.idProfessional = ? AND a.status = 'booked'
    ORDER BY a.date ASC, a.time ASC
  `, [idProfessional]);
  return rows;
};

module.exports = {
  create,
  findActiveSlot,
  findByProfessionalAndDate,
  findById,
  deleteById,
  findByClient,
  findByProfessional
};
