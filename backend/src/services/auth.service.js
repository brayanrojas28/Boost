const bcrypt = require("bcrypt");
const userRepo = require("../repositories/user.repository");
const professionalRepo = require("../repositories/professional.repository");
const { signToken } = require("../middlewares/auth");
const { withTransaction } = require("../utils/transaction");
const { toSelfProfile } = require("../utils/serializers");
const { conflict, unauthorized } = require("../utils/AppError");

const BCRYPT_ROUNDS = 10;
// Used to keep login timing similar when the user does not exist.
const DUMMY_HASH = "$2b$10$KMrMpYa/mHxlp1G8hrhNWuTpc8YiKsABjNtxqHVCOiTtAmBv1nKP6";

const buildSession = async (user) => {
  const professional = user.role === "professional" ? await professionalRepo.findByUserId(user.idUser) : null;
  return {
    token: signToken(user),
    user: toSelfProfile(user, professional),
  };
};

// Step 1 of registration: account (document, name, e-mail, password, role).
const register = async ({ userName, fullName, email, password, role }) => {
  if (await userRepo.findByUserName(userName)) {
    throw conflict("Ya existe una cuenta con ese número de documento.");
  }
  if (await userRepo.findByEmail(email)) {
    throw conflict("Ya existe una cuenta con ese correo electrónico.");
  }

  const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const idUser = await withTransaction(async (conn) => {
    const id = await userRepo.create({ userName, fullName, email, password: hashed, role }, conn);
    if (role === "professional") await professionalRepo.create(id, conn);
    return id;
  });

  const user = await userRepo.findById(idUser);
  return { message: "Cuenta creada correctamente.", ...(await buildSession(user)) };
};

const login = async ({ userName, password }) => {
  const user = await userRepo.findByUserName(userName);
  const valid = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !valid) {
    throw unauthorized("Número de documento o contraseña incorrectos.");
  }
  return { message: "Inicio de sesión exitoso.", ...(await buildSession(user)) };
};

module.exports = { register, login, BCRYPT_ROUNDS };
