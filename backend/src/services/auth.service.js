const crypto = require("crypto");
const bcrypt = require("bcrypt");
const env = require("../config/env");
const userRepo = require("../repositories/user.repository");
const professionalRepo = require("../repositories/professional.repository");
const mailService = require("./mail.service");
const { signToken } = require("../middlewares/auth");
const { withTransaction } = require("../utils/transaction");
const { toSelfProfile } = require("../utils/serializers");
const { badRequest, conflict, unauthorized } = require("../utils/AppError");
const logger = require("../utils/logger");

const BCRYPT_ROUNDS = 10;
// Used to keep login timing similar when the user does not exist.
const DUMMY_HASH = "$2b$10$KMrMpYa/mHxlp1G8hrhNWuTpc8YiKsABjNtxqHVCOiTtAmBv1nKP6";

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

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

const FORGOT_MESSAGE = "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.";

// Starts the recovery. The answer is always the same, so it never reveals which e-mails exist.
// Only the SHA-256 hash of the token is stored; the token itself travels in the e-mail link.
const forgotPassword = async ({ email }) => {
  const user = await userRepo.findByEmail(email);
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    await userRepo.setResetToken(user.idUser, sha256(token));
    const link = `${env.APP_URL}/reset-password?token=${token}`;
    try {
      await mailService.sendPasswordReset(user, link);
    } catch (err) {
      logger.error("No se pudo enviar el correo de recuperación:", err.message);
    }
  }
  return { message: FORGOT_MESSAGE };
};

const resetPassword = async ({ token, password }) => {
  const user = await userRepo.findByValidResetToken(sha256(token));
  if (!user) throw badRequest("El enlace de recuperación no es válido o ya expiró. Solicita uno nuevo.");
  await userRepo.updatePassword(user.idUser, await bcrypt.hash(password, BCRYPT_ROUNDS));
  return { message: "Tu contraseña fue actualizada. Ya puedes iniciar sesión." };
};

module.exports = { register, login, forgotPassword, resetPassword, BCRYPT_ROUNDS, FORGOT_MESSAGE };
