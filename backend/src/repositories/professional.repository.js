const db = require("../config/db");

// Explicit column list: never select users.password / resetToken for public views.
const PUBLIC_SELECT = `
  SELECT p.idProfessional, p.idUser, p.profession, p.experience, p.languages, p.softSkills,
         p.professionalLicense, p.profileImage, p.verificationStatus, p.verifiedAt, p.rejectionReason,
         u.fullName, u.city, u.bio, u.phoneNumber, u.profileImage AS userProfileImage
  FROM professional p
  INNER JOIN users u ON u.idUser = p.idUser
`;

const create = async (idUser, conn = db) => {
  const [result] = await conn.query("INSERT INTO professional (idUser) VALUES (?)", [idUser]);
  return result.insertId;
};

const findByUserId = async (idUser, conn = db) => {
  const [rows] = await conn.query("SELECT * FROM professional WHERE idUser = ?", [idUser]);
  return rows[0] || null;
};

const findById = async (idProfessional, conn = db) => {
  const [rows] = await conn.query("SELECT * FROM professional WHERE idProfessional = ?", [idProfessional]);
  return rows[0] || null;
};

// Inserts or updates the professional data of a user.
const upsertProfile = async (idUser, data, conn = db) => {
  await conn.query(
    `INSERT INTO professional (idUser, profession, experience, languages, softSkills, professionalLicense)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE profession = VALUES(profession), experience = VALUES(experience),
       languages = VALUES(languages), softSkills = VALUES(softSkills), professionalLicense = VALUES(professionalLicense)`,
    [
      idUser,
      data.profession,
      data.experience ?? null,
      JSON.stringify(data.languages || []),
      JSON.stringify(data.softSkills || []),
      data.professionalLicense,
    ]
  );
};

const setVerification = async (idProfessional, { status, verifiedBy = null, reason = null }, conn = db) => {
  await conn.query(
    `UPDATE professional
     SET verificationStatus = ?, verifiedAt = IF(? = 'verified', NOW(), NULL), verifiedBy = ?, rejectionReason = ?
     WHERE idProfessional = ?`,
    [status, status, verifiedBy, reason, idProfessional]
  );
};

/**
 * Lists professionals with a completed profile.
 * filters.statuses: array of verification statuses to include
 * filters.profession, filters.q (name search)
 */
const list = async ({ statuses = ["verified", "pending"], profession, q } = {}) => {
  const where = ["p.profession IS NOT NULL", "p.verificationStatus IN (?)"];
  const params = [statuses];
  if (profession) {
    where.push("p.profession = ?");
    params.push(profession);
  }
  if (q) {
    where.push("u.fullName LIKE ?");
    params.push(`%${q}%`);
  }
  const [rows] = await db.query(
    `${PUBLIC_SELECT} WHERE ${where.join(" AND ")}
     ORDER BY (p.verificationStatus = 'verified') DESC, u.fullName`,
    params
  );
  return rows;
};

const findPublicByUserId = async (idUser) => {
  const [rows] = await db.query(`${PUBLIC_SELECT} WHERE p.idUser = ?`, [idUser]);
  return rows[0] || null;
};

// For the admin panel (includes e-mail and verification data, never password).
const listForAdmin = async ({ status } = {}) => {
  const params = [];
  let where = "WHERE p.profession IS NOT NULL";
  if (status) {
    where += " AND p.verificationStatus = ?";
    params.push(status);
  }
  const [rows] = await db.query(
    `SELECT p.idProfessional, p.idUser, p.profession, p.experience, p.professionalLicense,
            p.verificationStatus, p.verifiedAt, p.rejectionReason,
            u.fullName, u.email, u.city, u.userName, u.createdAt, v.fullName AS verifiedByName
     FROM professional p
     INNER JOIN users u ON u.idUser = p.idUser
     LEFT JOIN users v ON v.idUser = p.verifiedBy
     ${where}
     ORDER BY (p.verificationStatus = 'pending') DESC, u.createdAt DESC`,
    params
  );
  return rows;
};

module.exports = {
  create,
  findByUserId,
  findById,
  upsertProfile,
  setVerification,
  list,
  findPublicByUserId,
  listForAdmin,
};
