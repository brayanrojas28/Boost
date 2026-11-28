const db = require("../config/db");

// NOTE: these functions return full rows (including the password hash) for internal use.
// Never send a row directly in a response: use utils/serializers.js.

const create = async ({ userName, fullName, email, password, role }, conn = db) => {
  const [result] = await conn.query(
    "INSERT INTO users (userName, fullName, email, password, role) VALUES (?, ?, ?, ?, ?)",
    [userName, fullName, email, password, role]
  );
  return result.insertId;
};

const findByUserName = async (userName) => {
  const [rows] = await db.query("SELECT * FROM users WHERE userName = ?", [userName]);
  return rows[0] || null;
};

const findByEmail = async (email) => {
  const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
  return rows[0] || null;
};

const findById = async (idUser) => {
  const [rows] = await db.query("SELECT * FROM users WHERE idUser = ?", [idUser]);
  return rows[0] || null;
};

const PROFILE_COLUMNS = ["phoneNumber", "city", "address", "birthDate", "occupation", "bio", "profileImage"];

// Updates only the whitelisted profile columns present in `data`.
const updateProfile = async (idUser, data, conn = db) => {
  const columns = PROFILE_COLUMNS.filter((col) => data[col] !== undefined);
  if (columns.length === 0) return;
  const sets = columns.map((col) => `${col} = ?`).join(", ");
  await conn.query(`UPDATE users SET ${sets} WHERE idUser = ?`, [...columns.map((col) => data[col]), idUser]);
};

// The token expires 60 minutes after being issued (computed with the database clock).
const setResetToken = async (idUser, tokenHash) => {
  await db.query(
    "UPDATE users SET resetToken = ?, resetTokenExp = DATE_ADD(NOW(), INTERVAL 60 MINUTE) WHERE idUser = ?",
    [tokenHash, idUser]
  );
};

const findByValidResetToken = async (tokenHash) => {
  const [rows] = await db.query("SELECT * FROM users WHERE resetToken = ? AND resetTokenExp > NOW()", [tokenHash]);
  return rows[0] || null;
};

const updatePassword = async (idUser, passwordHash) => {
  await db.query("UPDATE users SET password = ?, resetToken = NULL, resetTokenExp = NULL WHERE idUser = ?", [
    passwordHash,
    idUser,
  ]);
};

module.exports = {
  create,
  findByUserName,
  findByEmail,
  findById,
  updateProfile,
  setResetToken,
  findByValidResetToken,
  updatePassword,
};
