const db = require("../config/db");

// Marketplace of digital resources (digitalresource) and acquisitions.

const SELECT_BASE = `
  SELECT r.idResource, r.title, r.description, r.url, r.category, r.price, r.createdAt,
         p.idProfessional, p.idUser AS professionalUserId, p.profession, p.verificationStatus,
         u.fullName AS professionalName, u.profileImage AS professionalImage
  FROM digitalresource r
  INNER JOIN professional p ON p.idProfessional = r.idProfessional
  INNER JOIN users u ON u.idUser = p.idUser
`;

// Public catalog: only resources of verified professionals. Rows include `url`, but mappers
// only expose it to the owner or to users who obtained the resource.
const listPublic = async ({ category, q, professional } = {}) => {
  const where = ["p.verificationStatus = 'verified'"];
  const params = [];
  if (category) {
    where.push("r.category = ?");
    params.push(category);
  }
  if (q) {
    where.push("(r.title LIKE ? OR r.description LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  if (professional) {
    where.push("p.idUser = ?");
    params.push(professional);
  }
  const [rows] = await db.query(`${SELECT_BASE} WHERE ${where.join(" AND ")} ORDER BY r.createdAt DESC LIMIT 100`, params);
  return rows;
};

const listByProfessional = async (idProfessional) => {
  const [rows] = await db.query(`${SELECT_BASE} WHERE r.idProfessional = ? ORDER BY r.createdAt DESC`, [idProfessional]);
  return rows;
};

const listAcquiredByUser = async (idUser) => {
  const [rows] = await db.query(
    `${SELECT_BASE}
     INNER JOIN resource_acquisition ra ON ra.idResource = r.idResource
     WHERE ra.idUser = ?
     ORDER BY ra.createdAt DESC`,
    [idUser]
  );
  return rows;
};

const findById = async (idResource) => {
  const [rows] = await db.query(`${SELECT_BASE} WHERE r.idResource = ?`, [idResource]);
  return rows[0] || null;
};

const create = async ({ idProfessional, title, description, url, category, price }) => {
  const [result] = await db.query(
    "INSERT INTO digitalresource (idProfessional, title, description, url, category, price) VALUES (?, ?, ?, ?, ?, ?)",
    [idProfessional, title, description || null, url, category, price]
  );
  return result.insertId;
};

const update = async (idResource, { title, description, url, category, price }) => {
  await db.query(
    "UPDATE digitalresource SET title = ?, description = ?, url = ?, category = ?, price = ? WHERE idResource = ?",
    [title, description || null, url, category, price, idResource]
  );
};

// Number of clients that obtained the resource (free or paid).
const countAcquisitions = async (idResource) => {
  const [rows] = await db.query("SELECT COUNT(*) AS total FROM resource_acquisition WHERE idResource = ?", [idResource]);
  return Number(rows[0].total);
};

const remove = async (idResource) => {
  await db.query("DELETE FROM digitalresource WHERE idResource = ?", [idResource]);
};

const findAcquisition = async (idUser, idResource, conn = db) => {
  const [rows] = await conn.query("SELECT * FROM resource_acquisition WHERE idUser = ? AND idResource = ?", [
    idUser,
    idResource,
  ]);
  return rows[0] || null;
};

const createAcquisition = async ({ idUser, idResource, idPayment = null }, conn = db) => {
  await conn.query("INSERT INTO resource_acquisition (idUser, idResource, idPayment) VALUES (?, ?, ?)", [
    idUser,
    idResource,
    idPayment,
  ]);
};

module.exports = {
  listPublic,
  listByProfessional,
  listAcquiredByUser,
  findById,
  create,
  update,
  remove,
  countAcquisitions,
  findAcquisition,
  createAcquisition,
};
