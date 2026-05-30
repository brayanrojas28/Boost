const db = require("../config/db");

//Crear un usuario
const create = async ({ userName, fullName, email, password, role }) => {
  const [result] = await db.query(
    "INSERT INTO users (userName, fullName, email, password, role) VALUES (?, ?, ?, ?, ?)",
    [userName, fullName, email, password, role]
  );
  return result;
};

// Buscar usuario por nombre de usuario
const findByUserName = async (userName) => {
  const [rows] = await db.query(
    "SELECT * FROM users WHERE userName = ?",
    [userName]
  );
  return rows[0];
};

// Buscar usuario por idUser
const findById = async (idUser) => {
  const [rows] = await db.query("SELECT * FROM users WHERE idUser = ?", [idUser]);
  return rows[0];
};

const saveUser = async (data) => {
  let query = `
    UPDATE users SET phoneNumber = ?, city = ?, address = ?, birthDate = ?, occupation = ?, bio = ?
  `;
  const values = [
    data.phoneNumber,
    data.city,
    data.address,
    data.birthDate,
    data.occupation,
    data.bio
  ];
  
  if (data.profileImage !== undefined) {
    query += `, profileImage = ?`;
    values.push(data.profileImage);
  }
  
  query += ` WHERE idUser = ?`;
  values.push(data.idUser);

  await db.execute(query, values); // Actualizamos el usuario
  return {...data}; // Devolvemos el usuario actualizado
}

const updateUser = async (idUser, data) => {
  let query = `
    UPDATE users
    SET phoneNumber = ?, city = ?, address = ?, birthDate = ?, bio = ?
  `;

  const values = [
    data.phoneNumber,
    data.city,
    data.address,
    data.birthDate,
    data.bio
  ];

  if (data.profileImage !== undefined) {
    query += `, profileImage = ?`;
    values.push(data.profileImage);
  }

  query += ` WHERE idUser = ?`;
  values.push(idUser);

  await db.execute(query, values);
};

module.exports = { 
    create,
    findByUserName,
    saveUser,
    findById,
    updateUser
};


