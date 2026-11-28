jest.mock("../src/config/db", () => ({ query: jest.fn(), getConnection: jest.fn() }));
jest.mock("../src/utils/transaction", () => ({ withTransaction: (fn) => fn({}) }));
jest.mock("../src/repositories/professional.repository");
jest.mock("../src/repositories/log.repository");
jest.mock("../src/repositories/session.repository");
jest.mock("../src/repositories/activity.repository");
jest.mock("../src/repositories/resource.repository");
jest.mock("../src/repositories/payment.repository");
jest.mock("../src/repositories/contact.repository");

const request = require("supertest");
const { app } = require("../src/app");
const professionalRepo = require("../src/repositories/professional.repository");
const logRepo = require("../src/repositories/log.repository");
const sessionRepo = require("../src/repositories/session.repository");
const activityRepo = require("../src/repositories/activity.repository");
const resourceRepo = require("../src/repositories/resource.repository");
const paymentRepo = require("../src/repositories/payment.repository");
const contactRepo = require("../src/repositories/contact.repository");
const { authHeader, FUTURE_DATE, PAST_DATE } = require("./helpers");

const admin = () => authHeader(1, "admin");
const client = () => authHeader(5, "client");
const professional = () => authHeader(20, "professional");

beforeEach(() => jest.resetAllMocks());

describe("Verificación de credenciales profesionales", () => {
  const pendingRow = {
    idProfessional: 2,
    idUser: 20,
    profession: "psicología",
    professionalLicense: "TP-12345",
    verificationStatus: "pending",
  };
  const adminListRow = {
    ...pendingRow,
    fullName: "Laura Profesional",
    email: "laura@example.com",
    userName: "1000000002",
    createdAt: "2026-01-01 10:00:00",
  };

  test("solo un administrador accede al panel (401 sin sesión, 403 con otro rol)", async () => {
    const anonymous = await request(app).get("/api/admin/professionals");
    const asClient = await request(app).get("/api/admin/professionals").set(client());
    const asProfessional = await request(app).get("/api/admin/professionals").set(professional());
    expect(anonymous.status).toBe(401);
    expect(asClient.status).toBe(403);
    expect(asProfessional.status).toBe(403);
    expect(professionalRepo.listForAdmin).not.toHaveBeenCalled();
  });

  test("lista profesionales con sus credenciales (sin datos sensibles)", async () => {
    professionalRepo.listForAdmin.mockResolvedValue([adminListRow]);
    const res = await request(app).get("/api/admin/professionals?status=pending").set(admin());
    expect(res.status).toBe(200);
    expect(professionalRepo.listForAdmin).toHaveBeenCalledWith({ status: "pending" });
    expect(res.body[0]).toMatchObject({ professionalLicense: "TP-12345", verificationStatus: "pending" });
    expect(JSON.stringify(res.body)).not.toMatch(/password|resetToken/i);
  });

  test("el administrador aprueba una credencial y queda en el registro de actividad", async () => {
    professionalRepo.findById.mockResolvedValue(pendingRow);
    professionalRepo.listForAdmin.mockResolvedValue([{ ...adminListRow, verificationStatus: "verified" }]);

    const res = await request(app).post("/api/admin/professionals/2/verify").set(admin());

    expect(res.status).toBe(200);
    expect(professionalRepo.setVerification).toHaveBeenCalledWith(
      2,
      { status: "verified", verifiedBy: 1, reason: null },
      expect.anything()
    );
    expect(logRepo.add).toHaveBeenCalledWith(
      expect.objectContaining({ action: "credential_verified", idProfessional: 2, actorUserId: 1 }),
      expect.anything()
    );
    expect(res.body.professional.verificationStatus).toBe("verified");
  });

  test("rechazar exige un motivo de al menos 10 caracteres", async () => {
    professionalRepo.findById.mockResolvedValue(pendingRow);
    const withoutReason = await request(app).post("/api/admin/professionals/2/reject").set(admin()).send({});
    const shortReason = await request(app).post("/api/admin/professionals/2/reject").set(admin()).send({ reason: "no" });
    expect(withoutReason.status).toBe(400);
    expect(shortReason.status).toBe(400);
    expect(professionalRepo.setVerification).not.toHaveBeenCalled();
  });

  test("rechaza con motivo y lo guarda", async () => {
    professionalRepo.findById.mockResolvedValue(pendingRow);
    professionalRepo.listForAdmin.mockResolvedValue([{ ...adminListRow, verificationStatus: "rejected", rejectionReason: "Licencia no legible" }]);
    const res = await request(app)
      .post("/api/admin/professionals/2/reject")
      .set(admin())
      .send({ reason: "La licencia no es legible" });
    expect(res.status).toBe(200);
    expect(professionalRepo.setVerification).toHaveBeenCalledWith(
      2,
      { status: "rejected", verifiedBy: 1, reason: "La licencia no es legible" },
      expect.anything()
    );
    expect(logRepo.add).toHaveBeenCalledWith(expect.objectContaining({ action: "credential_rejected" }), expect.anything());
  });

  test("no se verifica un perfil incompleto ni dos veces la misma credencial", async () => {
    professionalRepo.findById.mockResolvedValueOnce({ ...pendingRow, professionalLicense: null });
    const incomplete = await request(app).post("/api/admin/professionals/2/verify").set(admin());
    professionalRepo.findById.mockResolvedValueOnce({ ...pendingRow, verificationStatus: "verified" });
    const twice = await request(app).post("/api/admin/professionals/2/verify").set(admin());
    professionalRepo.findById.mockResolvedValueOnce(null);
    const missing = await request(app).post("/api/admin/professionals/77/verify").set(admin());
    expect(incomplete.status).toBe(400);
    expect(twice.status).toBe(409);
    expect(missing.status).toBe(404);
  });
});

describe("Gestor de actividades", () => {
  const ownProfessional = { idProfessional: 2, idUser: 20, verificationStatus: "verified" };
  const activityRow = (overrides = {}) => ({
    idActivity: 4,
    idSession: null,
    idProfessional: 2,
    idUser: 5,
    title: "Registro diario",
    description: null,
    dueDate: FUTURE_DATE,
    status: "pending",
    completedAt: null,
    createdAt: "2026-01-01 10:00:00",
    clientName: "Camila Cliente",
    professionalUserId: 20,
    professionalName: "Laura Profesional",
    ...overrides,
  });

  test("el profesional asigna una actividad a un cliente con el que tiene cita", async () => {
    professionalRepo.findByUserId.mockResolvedValue(ownProfessional);
    sessionRepo.hasRelation.mockResolvedValue(true);
    activityRepo.create.mockResolvedValue(4);
    activityRepo.findById.mockResolvedValue(activityRow());

    const res = await request(app)
      .post("/api/activities")
      .set(professional())
      .send({ idUser: 5, title: "Registro diario", dueDate: FUTURE_DATE });

    expect(res.status).toBe(201);
    expect(activityRepo.create).toHaveBeenCalledWith(expect.objectContaining({ idProfessional: 2, idUser: 5 }));
    expect(res.body.activity).toMatchObject({ id: 4, title: "Registro diario", status: "pending" });
  });

  test("no se asignan actividades a clientes sin cita ni con fecha límite pasada", async () => {
    professionalRepo.findByUserId.mockResolvedValue(ownProfessional);
    sessionRepo.hasRelation.mockResolvedValueOnce(false);
    const noRelation = await request(app).post("/api/activities").set(professional()).send({ idUser: 5, title: "Tarea de prueba" });
    sessionRepo.hasRelation.mockResolvedValueOnce(true);
    const pastDue = await request(app)
      .post("/api/activities")
      .set(professional())
      .send({ idUser: 5, title: "Tarea de prueba", dueDate: PAST_DATE });
    expect(noRelation.status).toBe(403);
    expect(pastDue.status).toBe(400);
    expect(activityRepo.create).not.toHaveBeenCalled();
  });

  test("los clientes no pueden crear actividades (403)", async () => {
    const res = await request(app).post("/api/activities").set(client()).send({ idUser: 5, title: "Tarea de prueba" });
    expect(res.status).toBe(403);
  });

  test("el cliente marca su actividad como realizada; un tercero no puede (403)", async () => {
    activityRepo.findById.mockResolvedValue(activityRow());
    const ok = await request(app).patch("/api/activities/4/status").set(client()).send({ status: "done" });
    const stranger = await request(app).patch("/api/activities/4/status").set(authHeader(77, "client")).send({ status: "done" });
    expect(ok.status).toBe(200);
    expect(activityRepo.setStatus).toHaveBeenCalledWith(4, "done");
    expect(stranger.status).toBe(403);
  });

  test("cada rol ve su lista: el cliente las recibidas y el profesional las asignadas", async () => {
    activityRepo.listByOwner.mockResolvedValue([activityRow()]);
    professionalRepo.findByUserId.mockResolvedValue(ownProfessional);
    await request(app).get("/api/activities/me").set(client());
    expect(activityRepo.listByOwner).toHaveBeenLastCalledWith({ idUser: 5 }, undefined);
    await request(app).get("/api/activities/me?status=pending").set(professional());
    expect(activityRepo.listByOwner).toHaveBeenLastCalledWith({ idProfessional: 2 }, "pending");
  });

  test("solo quien asignó la actividad puede editarla o eliminarla", async () => {
    activityRepo.findById.mockResolvedValue(activityRow({ professionalUserId: 999 }));
    professionalRepo.findByUserId.mockResolvedValue(ownProfessional);
    const edit = await request(app).patch("/api/activities/4").set(professional()).send({ title: "Nuevo título" });
    const del = await request(app).delete("/api/activities/4").set(professional());
    expect(edit.status).toBe(403);
    expect(del.status).toBe(403);
    expect(activityRepo.remove).not.toHaveBeenCalled();
  });
});

describe("Marketplace de recursos digitales", () => {
  const resourceRow = (overrides = {}) => ({
    idResource: 3,
    title: "Plantilla de presupuesto",
    description: "Hoja de cálculo para organizar tus finanzas.",
    url: "https://example.com/secreto-del-recurso",
    category: "Finanzas",
    price: "15000.00",
    createdAt: "2026-01-01 10:00:00",
    idProfessional: 2,
    professionalUserId: 20,
    profession: "finanzas",
    verificationStatus: "verified",
    professionalName: "Laura Profesional",
    professionalImage: null,
    ...overrides,
  });

  test("el catálogo público nunca expone el enlace del recurso", async () => {
    resourceRepo.listPublic.mockResolvedValue([resourceRow()]);
    const res = await request(app).get("/api/resources");
    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ id: 3, price: 15000, isFree: false });
    expect(JSON.stringify(res.body)).not.toMatch(/secreto-del-recurso/);
  });

  test("el enlace solo lo ven el dueño y quien ya obtuvo el recurso", async () => {
    resourceRepo.findById.mockResolvedValue(resourceRow());

    resourceRepo.findAcquisition.mockResolvedValue(null);
    const notAcquired = await request(app).get("/api/resources/3").set(client());
    expect(notAcquired.body.url).toBeUndefined();
    expect(notAcquired.body.acquired).toBe(false);

    const anonymous = await request(app).get("/api/resources/3");
    expect(anonymous.body.url).toBeUndefined();

    resourceRepo.findAcquisition.mockResolvedValue({ idAcquisition: 1 });
    const acquired = await request(app).get("/api/resources/3").set(client());
    expect(acquired.body.url).toBe("https://example.com/secreto-del-recurso");

    const owner = await request(app).get("/api/resources/3").set(professional());
    expect(owner.body.url).toBe("https://example.com/secreto-del-recurso");
    expect(owner.body.isOwner).toBe(true);
  });

  test("los recursos de profesionales sin verificar no son visibles para el público (404)", async () => {
    resourceRepo.findById.mockResolvedValue(resourceRow({ verificationStatus: "pending" }));
    const res = await request(app).get("/api/resources/3");
    expect(res.status).toBe(404);
  });

  test("solo un profesional verificado publica recursos; el enlace debe ser http(s)", async () => {
    const body = {
      title: "Guía de respiración",
      description: "Ejercicios breves para momentos de estrés.",
      url: "https://example.com/guia",
      category: "Salud mental",
      price: 0,
    };
    professionalRepo.findByUserId.mockResolvedValueOnce({ idProfessional: 2, verificationStatus: "pending" });
    const pending = await request(app).post("/api/resources").set(professional()).send(body);

    const badUrl = await request(app).post("/api/resources").set(professional()).send({ ...body, url: "javascript:alert(1)" });

    professionalRepo.findByUserId.mockResolvedValue({ idProfessional: 2, verificationStatus: "verified" });
    resourceRepo.create.mockResolvedValue(8);
    resourceRepo.findById.mockResolvedValue(resourceRow({ idResource: 8, price: "0.00" }));
    const ok = await request(app).post("/api/resources").set(professional()).send(body);

    expect(pending.status).toBe(403);
    expect(badUrl.status).toBe(400);
    expect(ok.status).toBe(201);
    expect(resourceRepo.create).toHaveBeenCalledWith(expect.objectContaining({ idProfessional: 2, title: "Guía de respiración" }));
  });

  test("un profesional no puede editar ni borrar recursos de otro (403)", async () => {
    resourceRepo.findById.mockResolvedValue(resourceRow({ professionalUserId: 999 }));
    const body = { title: "Título nuevo", description: "Descripción suficientemente larga.", url: "https://example.com/x", category: "Finanzas", price: 0 };
    const edit = await request(app).put("/api/resources/3").set(professional()).send(body);
    const del = await request(app).delete("/api/resources/3").set(professional());
    expect(edit.status).toBe(403);
    expect(del.status).toBe(403);
    expect(resourceRepo.update).not.toHaveBeenCalled();
    expect(resourceRepo.remove).not.toHaveBeenCalled();
  });

  test("no se puede borrar un recurso que ya adquirieron clientes (409); sin adquisiciones sí", async () => {
    resourceRepo.findById.mockResolvedValue(resourceRow());
    resourceRepo.countAcquisitions.mockResolvedValueOnce(2).mockResolvedValueOnce(0);

    const blocked = await request(app).delete("/api/resources/3").set(professional());
    expect(blocked.status).toBe(409);
    expect(blocked.body.error).toMatch(/ya fue adquirido/);
    expect(resourceRepo.remove).not.toHaveBeenCalled();

    const ok = await request(app).delete("/api/resources/3").set(professional());
    expect(ok.status).toBe(200);
    expect(resourceRepo.remove).toHaveBeenCalledWith(3);
  });

  test("obtener un recurso gratuito crea la adquisición; uno con costo exige el pago", async () => {
    resourceRepo.findById.mockResolvedValueOnce(resourceRow({ price: "0.00" }));
    resourceRepo.findById.mockResolvedValue(resourceRow({ price: "0.00" }));
    resourceRepo.findAcquisition.mockResolvedValue(null);
    const free = await request(app).post("/api/resources/3/acquire").set(client());
    expect(free.status).toBe(200);
    expect(resourceRepo.createAcquisition).toHaveBeenCalledWith({ idUser: 5, idResource: 3 });

    resourceRepo.findById.mockResolvedValue(resourceRow());
    const paid = await request(app).post("/api/resources/3/acquire").set(client());
    expect(paid.status).toBe(400);
  });
});

describe("Pago de demostración (simulado)", () => {
  const paidResource = {
    idResource: 3,
    title: "Plantilla de presupuesto",
    url: "https://example.com/recurso",
    price: "15000.00",
    verificationStatus: "verified",
  };

  test("aprueba el pago simulado, crea la adquisición y no maneja datos de tarjeta", async () => {
    resourceRepo.findById.mockResolvedValue(paidResource);
    resourceRepo.findAcquisition.mockResolvedValue(null);
    paymentRepo.create.mockResolvedValue(11);
    paymentRepo.findById.mockResolvedValue({
      idPayment: 11,
      idResource: 3,
      amount: "15000.00",
      currency: "COP",
      status: "approved",
      mode: "demo",
      reference: "BOOST-DEMO-ABC",
      createdAt: "2026-01-01 10:00:00",
      resourceTitle: "Plantilla de presupuesto",
    });

    const res = await request(app).post("/api/payments/checkout").set(client()).send({ idResource: 3, cardNumber: "4111111111111111" });

    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/simulado/i);
    expect(res.body.message).toMatch(/ningún cobro real/i);
    expect(res.body.payment).toMatchObject({ amount: 15000, mode: "demo", status: "approved" });
    expect(res.body.resource.url).toBe("https://example.com/recurso");
    expect(resourceRepo.createAcquisition).toHaveBeenCalledWith({ idUser: 5, idResource: 3, idPayment: 11 }, expect.anything());
    // el número de tarjeta enviado se ignora: nunca llega a la capa de datos
    expect(JSON.stringify(paymentRepo.create.mock.calls)).not.toMatch(/4111/);
  });

  test("no cobra recursos gratuitos ni recursos ya obtenidos", async () => {
    resourceRepo.findById.mockResolvedValueOnce({ ...paidResource, price: "0.00" });
    const free = await request(app).post("/api/payments/checkout").set(client()).send({ idResource: 3 });
    resourceRepo.findById.mockResolvedValueOnce(paidResource);
    resourceRepo.findAcquisition.mockResolvedValueOnce({ idAcquisition: 1 });
    const again = await request(app).post("/api/payments/checkout").set(client()).send({ idResource: 3 });
    expect(free.status).toBe(400);
    expect(again.status).toBe(409);
    expect(paymentRepo.create).not.toHaveBeenCalled();
  });

  test("solo los clientes pueden comprar (403 para profesionales)", async () => {
    const res = await request(app).post("/api/payments/checkout").set(professional()).send({ idResource: 3 });
    expect(res.status).toBe(403);
  });
});

describe("Contacto", () => {
  const message = { name: "Visitante", email: "visita@example.com", subject: "Consulta", message: "Quisiera más información sobre los servicios." };

  test("cualquiera puede escribir al equipo de BOOST (sin iniciar sesión)", async () => {
    const res = await request(app).post("/api/contact").send(message);
    expect(res.status).toBe(201);
    expect(contactRepo.create).toHaveBeenCalledWith(expect.objectContaining({ idSender: null, idProfessional: null, email: "visita@example.com" }));
  });

  test("también se puede escribir a un profesional; si no existe responde 404", async () => {
    professionalRepo.findByUserId.mockResolvedValueOnce({ idProfessional: 2, verificationStatus: "verified" });
    const ok = await request(app).post("/api/contact").send({ ...message, professional: 20 });
    professionalRepo.findByUserId.mockResolvedValueOnce(null);
    const missing = await request(app).post("/api/contact").send({ ...message, professional: 999 });
    expect(ok.status).toBe(201);
    expect(contactRepo.create).toHaveBeenCalledWith(expect.objectContaining({ idProfessional: 2 }));
    expect(missing.status).toBe(404);
  });

  test("valida los campos obligatorios (400)", async () => {
    const res = await request(app).post("/api/contact").send({ name: "A", email: "mal", message: "corto" });
    expect(res.status).toBe(400);
    expect(contactRepo.create).not.toHaveBeenCalled();
  });

  test("la bandeja es privada: solo profesionales y administradores", async () => {
    const anonymous = await request(app).get("/api/messages");
    const asClient = await request(app).get("/api/messages").set(client());
    contactRepo.listInbox.mockResolvedValue([]);
    professionalRepo.findByUserId.mockResolvedValue({ idProfessional: 2 });
    const asProfessional = await request(app).get("/api/messages").set(professional());
    const asAdmin = await request(app).get("/api/messages").set(admin());
    expect(anonymous.status).toBe(401);
    expect(asClient.status).toBe(403);
    expect(asProfessional.status).toBe(200);
    expect(contactRepo.listInbox).toHaveBeenCalledWith({ idProfessional: 2 });
    expect(asAdmin.status).toBe(200);
    expect(contactRepo.listInbox).toHaveBeenLastCalledWith({ team: true });
  });
});
