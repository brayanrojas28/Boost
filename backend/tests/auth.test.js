jest.mock("../src/config/db", () => ({ query: jest.fn(), getConnection: jest.fn() }));
jest.mock("../src/utils/transaction", () => ({ withTransaction: (fn) => fn({}) }));
jest.mock("../src/repositories/user.repository");
jest.mock("../src/repositories/professional.repository");
jest.mock("../src/services/mail.service");

const crypto = require("crypto");
const bcrypt = require("bcrypt");
const request = require("supertest");
const { app } = require("../src/app");
const userRepo = require("../src/repositories/user.repository");
const professionalRepo = require("../src/repositories/professional.repository");
const mailService = require("../src/services/mail.service");
const { authHeader } = require("./helpers");

const validRegistration = {
  userName: "1234567890",
  fullName: "Ana Prueba",
  email: "ana@example.com",
  password: "Clave1234",
  role: "client",
};

const storedUser = (overrides = {}) => ({
  idUser: 7,
  userName: "1234567890",
  fullName: "Ana Prueba",
  email: "ana@example.com",
  password: "SECRET_HASH_VALUE",
  role: "client",
  resetToken: "SECRET_TOKEN_VALUE",
  createdAt: "2026-01-01 10:00:00",
  ...overrides,
});

beforeEach(() => jest.resetAllMocks());

describe("RF1 - Registro e inicio de sesión", () => {
  // Caso de prueba 1: dado que un usuario ingresa sus datos correctamente, cuando presiona
  // «Registrarse», entonces el sistema almacena la información y permite el acceso.
  test("registra al usuario, guarda la contraseña cifrada y devuelve un token de acceso", async () => {
    userRepo.findByUserName.mockResolvedValue(null);
    userRepo.findByEmail.mockResolvedValue(null);
    userRepo.create.mockResolvedValue(7);
    userRepo.findById.mockResolvedValue(storedUser());

    const res = await request(app).post("/api/auth/register").send(validRegistration);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ id: 7, role: "client", email: "ana@example.com" });

    const saved = userRepo.create.mock.calls[0][0];
    expect(saved.password).not.toBe("Clave1234");
    expect(saved.password).toMatch(/^\$2[aby]\$/);
    expect(await bcrypt.compare("Clave1234", saved.password)).toBe(true);
  });

  test("un profesional recibe además su registro profesional en estado pendiente", async () => {
    userRepo.findByUserName.mockResolvedValue(null);
    userRepo.findByEmail.mockResolvedValue(null);
    userRepo.create.mockResolvedValue(8);
    userRepo.findById.mockResolvedValue(storedUser({ idUser: 8, role: "professional" }));
    professionalRepo.create.mockResolvedValue(3);
    professionalRepo.findByUserId.mockResolvedValue({
      idProfessional: 3,
      idUser: 8,
      verificationStatus: "pending",
      languages: null,
      softSkills: null,
    });

    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validRegistration, role: "professional" });

    expect(res.status).toBe(201);
    expect(professionalRepo.create).toHaveBeenCalledWith(8, expect.anything());
    expect(res.body.user.verificationStatus).toBe("pending");
  });

  test("no deja registrar un documento ya existente (409)", async () => {
    userRepo.findByUserName.mockResolvedValue(storedUser());
    const res = await request(app).post("/api/auth/register").send(validRegistration);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/documento/i);
    expect(userRepo.create).not.toHaveBeenCalled();
  });

  test("valida los datos: contraseña corta, correo inválido y rol no permitido (400)", async () => {
    const short = await request(app).post("/api/auth/register").send({ ...validRegistration, password: "123" });
    const badEmail = await request(app).post("/api/auth/register").send({ ...validRegistration, email: "no-es-correo" });
    const adminRole = await request(app).post("/api/auth/register").send({ ...validRegistration, role: "admin" });
    expect(short.status).toBe(400);
    expect(badEmail.status).toBe(400);
    expect(adminRole.status).toBe(400); // nadie puede registrarse como administrador
    expect(userRepo.create).not.toHaveBeenCalled();
  });

  test("inicia sesión con credenciales correctas", async () => {
    userRepo.findByUserName.mockResolvedValue(storedUser({ password: await bcrypt.hash("Clave1234", 4) }));
    const res = await request(app).post("/api/auth/login").send({ userName: "1234567890", password: "Clave1234" });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.id).toBe(7);
  });

  test("rechaza contraseña incorrecta y usuario inexistente con el mismo mensaje (401)", async () => {
    userRepo.findByUserName.mockResolvedValueOnce(storedUser({ password: await bcrypt.hash("Clave1234", 4) }));
    const wrongPassword = await request(app).post("/api/auth/login").send({ userName: "1234567890", password: "otra" });
    userRepo.findByUserName.mockResolvedValueOnce(null);
    const unknownUser = await request(app).post("/api/auth/login").send({ userName: "999999999", password: "Clave1234" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body.error).toBe(unknownUser.body.error);
  });

  test("ninguna respuesta de autenticación incluye el hash de la contraseña ni tokens de recuperación", async () => {
    userRepo.findByUserName.mockResolvedValue(storedUser({ password: await bcrypt.hash("Clave1234", 4) }));
    const res = await request(app).post("/api/auth/login").send({ userName: "1234567890", password: "Clave1234" });
    expect(JSON.stringify(res.body)).not.toMatch(/password|resetToken|SECRET_TOKEN_VALUE/i);
  });
});

describe("GET /api/users/:idUser (corrección de seguridad P0)", () => {
  test("requiere iniciar sesión (401)", async () => {
    const res = await request(app).get("/api/users/7");
    expect(res.status).toBe(401);
    expect(userRepo.findById).not.toHaveBeenCalled();
  });

  test("un usuario no puede consultar el perfil de otro (403)", async () => {
    const res = await request(app).get("/api/users/7").set(authHeader(5, "client"));
    expect(res.status).toBe(403);
    expect(userRepo.findById).not.toHaveBeenCalled();
  });

  test("devuelve el perfil propio sin password ni resetToken", async () => {
    userRepo.findById.mockResolvedValue(storedUser());
    const res = await request(app).get("/api/users/7").set(authHeader(7, "client"));
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe("Ana Prueba");
    expect(JSON.stringify(res.body)).not.toMatch(/SECRET_HASH_VALUE|SECRET_TOKEN_VALUE|password|resetToken/i);
  });

  test("un administrador sí puede consultar cualquier perfil", async () => {
    userRepo.findById.mockResolvedValue(storedUser());
    const res = await request(app).get("/api/users/7").set(authHeader(1, "admin"));
    expect(res.status).toBe(200);
  });
});

describe("Recuperación de contraseña", () => {
  test("responde igual exista o no el correo (no revela usuarios)", async () => {
    userRepo.findByEmail.mockResolvedValueOnce(null);
    const unknown = await request(app).post("/api/auth/forgot-password").send({ email: "nadie@example.com" });

    userRepo.findByEmail.mockResolvedValueOnce(storedUser());
    mailService.sendPasswordReset.mockResolvedValue({ delivered: false });
    const known = await request(app).post("/api/auth/forgot-password").send({ email: "ana@example.com" });

    expect(unknown.status).toBe(200);
    expect(known.status).toBe(200);
    expect(unknown.body).toEqual(known.body);
    expect(userRepo.setResetToken).toHaveBeenCalledTimes(1);
  });

  test("guarda solo el hash SHA-256 del token y envía el token en el enlace del correo", async () => {
    userRepo.findByEmail.mockResolvedValue(storedUser());
    mailService.sendPasswordReset.mockResolvedValue({ delivered: false });

    await request(app).post("/api/auth/forgot-password").send({ email: "ana@example.com" });

    const [, storedHash] = userRepo.setResetToken.mock.calls[0];
    const link = mailService.sendPasswordReset.mock.calls[0][1];
    const token = new URL(link).searchParams.get("token");
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(storedHash).toBe(crypto.createHash("sha256").update(token).digest("hex"));
    expect(storedHash).not.toBe(token);
  });

  test("restablece la contraseña con un token válido y la guarda cifrada", async () => {
    userRepo.findByValidResetToken.mockResolvedValue(storedUser());
    const token = "a".repeat(64);
    const res = await request(app).post("/api/auth/reset-password").send({ token, password: "NuevaClave99" });

    expect(res.status).toBe(200);
    const [idUser, newHash] = userRepo.updatePassword.mock.calls[0];
    expect(idUser).toBe(7);
    expect(await bcrypt.compare("NuevaClave99", newHash)).toBe(true);
    expect(userRepo.findByValidResetToken).toHaveBeenCalledWith(crypto.createHash("sha256").update(token).digest("hex"));
  });

  test("rechaza un token inválido o vencido (400) y un formato de token incorrecto", async () => {
    userRepo.findByValidResetToken.mockResolvedValue(null);
    const expired = await request(app).post("/api/auth/reset-password").send({ token: "b".repeat(64), password: "NuevaClave99" });
    const malformed = await request(app).post("/api/auth/reset-password").send({ token: "corto", password: "NuevaClave99" });
    expect(expired.status).toBe(400);
    expect(malformed.status).toBe(400);
    expect(userRepo.updatePassword).not.toHaveBeenCalled();
  });
});
