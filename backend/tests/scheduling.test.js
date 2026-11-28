jest.mock("../src/config/db", () => ({ query: jest.fn(), getConnection: jest.fn() }));
jest.mock("../src/utils/transaction", () => ({ withTransaction: (fn) => fn({}) }));
jest.mock("../src/repositories/availability.repository");
jest.mock("../src/repositories/session.repository");
jest.mock("../src/repositories/log.repository");
jest.mock("../src/repositories/professional.repository");

const request = require("supertest");
const { app } = require("../src/app");
const availabilityRepo = require("../src/repositories/availability.repository");
const sessionRepo = require("../src/repositories/session.repository");
const logRepo = require("../src/repositories/log.repository");
const professionalRepo = require("../src/repositories/professional.repository");
const { authHeader, FUTURE_DATE, PAST_DATE, slotRow, sessionRow, sessionDetail } = require("./helpers");

const client = () => authHeader(5, "client");
const professional = () => authHeader(20, "professional");

beforeEach(() => jest.resetAllMocks());

describe("RF2 - Agendamiento de citas: reservar", () => {
  // Caso de prueba 2: dado que un usuario selecciona un profesional y una fecha disponible,
  // cuando confirma la cita, entonces el sistema registra la reserva y bloquea el horario.
  test("registra la cita, bloquea el horario y guarda el registro de actividad", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(slotRow());
    sessionRepo.create.mockResolvedValue(99);
    sessionRepo.findDetailById.mockResolvedValue(sessionDetail());

    const res = await request(app).post("/api/sessions").set(client()).send({ idAvailability: 10 });

    expect(res.status).toBe(201);
    expect(res.body.session).toMatchObject({ id: 99, status: "booked", date: FUTURE_DATE, startTime: "10:00" });
    expect(sessionRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ idUser: 5, idProfessional: 2, idAvailability: 10 }),
      expect.anything()
    );
    // el horario queda bloqueado
    expect(availabilityRepo.setStatus).toHaveBeenCalledWith(10, "booked", expect.anything());
    // registro: quién agendó, qué servicio, fecha y hora
    expect(logRepo.add).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "booked",
        actorUserId: 5,
        detail: expect.objectContaining({ service: "psicología", date: FUTURE_DATE, startTime: "10:00" }),
      }),
      expect.anything()
    );
  });

  test("no permite reservar un horario ya ocupado (doble reserva, 409)", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(slotRow({ status: "booked" }));
    const res = await request(app).post("/api/sessions").set(client()).send({ idAvailability: 10 });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/ya no está disponible/i);
    expect(sessionRepo.create).not.toHaveBeenCalled();
    expect(availabilityRepo.setStatus).not.toHaveBeenCalled();
  });

  test("si dos clientes reservan a la vez, el índice único rechaza al segundo (409)", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(slotRow());
    const duplicate = Object.assign(new Error("Duplicate entry"), { code: "ER_DUP_ENTRY" });
    sessionRepo.create.mockRejectedValue(duplicate);
    const res = await request(app).post("/api/sessions").set(client()).send({ idAvailability: 10 });
    expect(res.status).toBe(409);
    expect(availabilityRepo.setStatus).not.toHaveBeenCalled();
  });

  test("no permite reservar horarios en el pasado (400)", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(slotRow({ date: PAST_DATE }));
    const res = await request(app).post("/api/sessions").set(client()).send({ idAvailability: 10 });
    expect(res.status).toBe(400);
    expect(sessionRepo.create).not.toHaveBeenCalled();
  });

  test("no permite reservar con un profesional sin credencial verificada (403)", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(slotRow({ verificationStatus: "pending" }));
    const res = await request(app).post("/api/sessions").set(client()).send({ idAvailability: 10 });
    expect(res.status).toBe(403);
    expect(sessionRepo.create).not.toHaveBeenCalled();
  });

  test("no permite agendar una cita contigo mismo (400)", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(slotRow({ professionalUserId: 5 }));
    const res = await request(app).post("/api/sessions").set(client()).send({ idAvailability: 10 });
    expect(res.status).toBe(400);
  });

  test("responde 404 si el horario no existe y 400 si el identificador no es válido", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(null);
    const missing = await request(app).post("/api/sessions").set(client()).send({ idAvailability: 123 });
    const invalid = await request(app).post("/api/sessions").set(client()).send({ idAvailability: "abc" });
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(400);
  });

  test("solo los clientes pueden reservar (un profesional recibe 403)", async () => {
    const res = await request(app).post("/api/sessions").set(professional()).send({ idAvailability: 10 });
    expect(res.status).toBe(403);
  });
});

describe("RF2 - Agendamiento de citas: modificar (reprogramar)", () => {
  const otherSlot = slotRow({ idAvailability: 11, startTime: "11:00:00", endTime: "12:00:00" });
  const mockSlots = (map) =>
    availabilityRepo.findByIdWithProfessional.mockImplementation(async (id) => map[id] || null);

  test("mueve la cita al nuevo horario, libera el anterior y lo registra", async () => {
    sessionRepo.findById.mockResolvedValue(sessionRow());
    mockSlots({ 10: slotRow(), 11: otherSlot });
    sessionRepo.findDetailById.mockResolvedValue(sessionDetail({ idAvailability: 11 }));

    const res = await request(app).post("/api/sessions/99/reschedule").set(client()).send({ idAvailability: 11 });

    expect(res.status).toBe(200);
    expect(sessionRepo.changeSlot).toHaveBeenCalledWith(99, 11, expect.anything());
    expect(availabilityRepo.setStatus).toHaveBeenCalledWith(10, "available", expect.anything());
    expect(availabilityRepo.setStatus).toHaveBeenCalledWith(11, "booked", expect.anything());
    expect(logRepo.add).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "rescheduled",
        detail: expect.objectContaining({ from: expect.any(Object), to: expect.any(Object) }),
      }),
      expect.anything()
    );
  });

  test("no permite reprogramar a un horario de otro profesional (400)", async () => {
    sessionRepo.findById.mockResolvedValue(sessionRow());
    mockSlots({ 10: slotRow(), 11: { ...otherSlot, idProfessional: 999 } });
    const res = await request(app).post("/api/sessions/99/reschedule").set(client()).send({ idAvailability: 11 });
    expect(res.status).toBe(400);
    expect(sessionRepo.changeSlot).not.toHaveBeenCalled();
  });

  test("no permite reprogramar a un horario ocupado (409)", async () => {
    sessionRepo.findById.mockResolvedValue(sessionRow());
    mockSlots({ 10: slotRow(), 11: { ...otherSlot, status: "booked" } });
    const res = await request(app).post("/api/sessions/99/reschedule").set(client()).send({ idAvailability: 11 });
    expect(res.status).toBe(409);
  });

  test("un tercero no puede reprogramar la cita (403)", async () => {
    sessionRepo.findById.mockResolvedValue(sessionRow());
    const res = await request(app).post("/api/sessions/99/reschedule").set(authHeader(77, "client")).send({ idAvailability: 11 });
    expect(res.status).toBe(403);
    expect(sessionRepo.changeSlot).not.toHaveBeenCalled();
  });
});

describe("RF2 - Agendamiento de citas: cancelar", () => {
  test("el cliente cancela: la cita se conserva como cancelada y el horario se libera", async () => {
    sessionRepo.findById.mockResolvedValue(sessionRow());
    sessionRepo.findDetailById.mockResolvedValue(sessionDetail({ status: "cancelled", cancelledBy: "client" }));

    const res = await request(app).post("/api/sessions/99/cancel").set(client());

    expect(res.status).toBe(200);
    expect(res.body.session.status).toBe("cancelled");
    expect(sessionRepo.setStatus).toHaveBeenCalledWith(99, "cancelled", "client", expect.anything());
    expect(availabilityRepo.setStatus).toHaveBeenCalledWith(10, "available", expect.anything());
    expect(logRepo.add).toHaveBeenCalledWith(expect.objectContaining({ action: "cancelled" }), expect.anything());
  });

  test("el profesional también puede cancelar y queda registrado quién canceló", async () => {
    sessionRepo.findById.mockResolvedValue(sessionRow());
    sessionRepo.findDetailById.mockResolvedValue(sessionDetail({ status: "cancelled", cancelledBy: "professional" }));
    const res = await request(app).post("/api/sessions/99/cancel").set(professional());
    expect(res.status).toBe(200);
    expect(sessionRepo.setStatus).toHaveBeenCalledWith(99, "cancelled", "professional", expect.anything());
  });

  test("un usuario ajeno a la cita no puede cancelarla (403)", async () => {
    sessionRepo.findById.mockResolvedValue(sessionRow());
    const res = await request(app).post("/api/sessions/99/cancel").set(authHeader(77, "client"));
    expect(res.status).toBe(403);
    expect(sessionRepo.setStatus).not.toHaveBeenCalled();
  });

  test("no se puede cancelar dos veces ni una cita que ya pasó", async () => {
    sessionRepo.findById.mockResolvedValueOnce(sessionRow({ status: "cancelled" }));
    const twice = await request(app).post("/api/sessions/99/cancel").set(client());
    sessionRepo.findById.mockResolvedValueOnce(sessionRow({ date: PAST_DATE }));
    const past = await request(app).post("/api/sessions/99/cancel").set(client());
    expect(twice.status).toBe(409);
    expect(past.status).toBe(400);
  });

  test("responde 404 si la cita no existe", async () => {
    sessionRepo.findById.mockResolvedValue(null);
    const res = await request(app).post("/api/sessions/12345/cancel").set(client());
    expect(res.status).toBe(404);
  });
});

describe("Marcar una cita como realizada", () => {
  test("solo cuando ya comenzó y solo el profesional de la cita", async () => {
    sessionRepo.findById.mockResolvedValueOnce(sessionRow()); // futura
    const early = await request(app).post("/api/sessions/99/complete").set(professional());

    sessionRepo.findById.mockResolvedValueOnce(sessionRow({ date: PAST_DATE }));
    const byClient = await request(app).post("/api/sessions/99/complete").set(client());

    sessionRepo.findById.mockResolvedValueOnce(sessionRow({ date: PAST_DATE }));
    sessionRepo.findDetailById.mockResolvedValue(sessionDetail({ status: "completed", date: PAST_DATE }));
    const ok = await request(app).post("/api/sessions/99/complete").set(professional());

    expect(early.status).toBe(400);
    expect(byClient.status).toBe(403); // los clientes no tienen acceso a este endpoint
    expect(ok.status).toBe(200);
    expect(sessionRepo.setStatus).toHaveBeenCalledWith(99, "completed", null, expect.anything());
  });
});

describe("Disponibilidad del profesional", () => {
  const verifiedProfessional = { idProfessional: 2, idUser: 20, verificationStatus: "verified" };

  test("crea horarios consecutivos dentro del rango pedido", async () => {
    professionalRepo.findByUserId.mockResolvedValue(verifiedProfessional);
    const existing = { idAvailability: 7, date: FUTURE_DATE, startTime: "15:00:00", endTime: "16:00:00", status: "blocked" };
    availabilityRepo.listByProfessionalAndDate
      .mockResolvedValueOnce([existing])
      .mockResolvedValueOnce([
        { idAvailability: 11, date: FUTURE_DATE, startTime: "09:00:00", endTime: "10:00:00", status: "available" },
        { idAvailability: 12, date: FUTURE_DATE, startTime: "10:00:00", endTime: "11:00:00", status: "available" },
        { idAvailability: 13, date: FUTURE_DATE, startTime: "11:00:00", endTime: "12:00:00", status: "available" },
        existing,
      ]);

    const res = await request(app)
      .post("/api/availability")
      .set(professional())
      .send({ date: FUTURE_DATE, startTime: "09:00", endTime: "12:00", slotMinutes: 60 });

    expect(res.status).toBe(201);
    const slots = availabilityRepo.insertMany.mock.calls[0][1];
    expect(slots.map((s) => `${s.startTime}-${s.endTime}`)).toEqual(["09:00-10:00", "10:00-11:00", "11:00-12:00"]);
    // The response returns only the new slots, with their id and status.
    expect(res.body.slots.map((s) => [s.id, s.startTime, s.status])).toEqual([
      [11, "09:00", "available"],
      [12, "10:00", "available"],
      [13, "11:00", "available"],
    ]);
  });

  test("rechaza horarios que se cruzan con los ya publicados (409)", async () => {
    professionalRepo.findByUserId.mockResolvedValue(verifiedProfessional);
    availabilityRepo.listByProfessionalAndDate.mockResolvedValue([
      { idAvailability: 1, date: FUTURE_DATE, startTime: "10:00:00", endTime: "11:00:00", status: "available" },
    ]);
    const res = await request(app)
      .post("/api/availability")
      .set(professional())
      .send({ date: FUTURE_DATE, startTime: "09:30", endTime: "10:30", slotMinutes: 30 });
    expect(res.status).toBe(409);
    expect(availabilityRepo.insertMany).not.toHaveBeenCalled();
  });

  test("un profesional sin verificar no puede publicar disponibilidad (403)", async () => {
    professionalRepo.findByUserId.mockResolvedValue({ ...verifiedProfessional, verificationStatus: "pending" });
    const res = await request(app)
      .post("/api/availability")
      .set(professional())
      .send({ date: FUTURE_DATE, startTime: "09:00", endTime: "10:00" });
    expect(res.status).toBe(403);
  });

  test("valida fecha, hora y fecha pasada", async () => {
    professionalRepo.findByUserId.mockResolvedValue(verifiedProfessional);
    const badTime = await request(app).post("/api/availability").set(professional()).send({ date: FUTURE_DATE, startTime: "9", endTime: "10:00" });
    const reversed = await request(app).post("/api/availability").set(professional()).send({ date: FUTURE_DATE, startTime: "12:00", endTime: "10:00" });
    const past = await request(app).post("/api/availability").set(professional()).send({ date: PAST_DATE, startTime: "09:00", endTime: "10:00" });
    expect(badTime.status).toBe(400);
    expect(reversed.status).toBe(400);
    expect(past.status).toBe(400);
  });

  test("el público solo ve horarios libres; el dueño ve todos con quién reservó", async () => {
    professionalRepo.findByUserId.mockResolvedValue(verifiedProfessional);
    availabilityRepo.listByProfessionalAndDate.mockResolvedValue([
      { idAvailability: 1, date: FUTURE_DATE, startTime: "09:00:00", endTime: "10:00:00", status: "available" },
      { idAvailability: 2, date: FUTURE_DATE, startTime: "10:00:00", endTime: "11:00:00", status: "booked", idSession: 9, clientName: "Camila" },
      { idAvailability: 3, date: FUTURE_DATE, startTime: "11:00:00", endTime: "12:00:00", status: "blocked" },
    ]);

    const asPublic = await request(app).get(`/api/availability?professional=20&date=${FUTURE_DATE}`);
    const asOwner = await request(app).get(`/api/availability?professional=20&date=${FUTURE_DATE}`).set(professional());

    expect(asPublic.status).toBe(200);
    expect(asPublic.body.map((s) => s.id)).toEqual([1]);
    expect(JSON.stringify(asPublic.body)).not.toMatch(/Camila/);
    expect(asOwner.body.map((s) => s.id)).toEqual([1, 2, 3]);
    expect(asOwner.body[1].booking).toMatchObject({ clientName: "Camila" });
  });

  test("no se elimina un horario con cita; si tiene historial se bloquea en lugar de borrarse", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValueOnce(slotRow({ status: "booked" }));
    const booked = await request(app).delete("/api/availability/10").set(professional());

    availabilityRepo.findByIdWithProfessional.mockResolvedValueOnce(slotRow());
    availabilityRepo.hasSessions.mockResolvedValue(true);
    const withHistory = await request(app).delete("/api/availability/10").set(professional());

    expect(booked.status).toBe(409);
    expect(withHistory.status).toBe(200);
    expect(withHistory.body.removed).toBe(false);
    expect(availabilityRepo.setStatus).toHaveBeenCalledWith(10, "blocked");
    expect(availabilityRepo.deleteById).not.toHaveBeenCalled();
  });

  test("un profesional no puede modificar horarios de otro (403)", async () => {
    availabilityRepo.findByIdWithProfessional.mockResolvedValue(slotRow({ professionalUserId: 555 }));
    const res = await request(app).delete("/api/availability/10").set(professional());
    expect(res.status).toBe(403);
  });
});

describe("Mis citas y registro de actividad", () => {
  test("el cliente ve sus citas y el profesional las suyas", async () => {
    sessionRepo.listByOwner.mockResolvedValue([sessionDetail()]);
    professionalRepo.findByUserId.mockResolvedValue({ idProfessional: 2, idUser: 20 });

    const asClient = await request(app).get("/api/sessions/me").set(client());
    expect(sessionRepo.listByOwner).toHaveBeenLastCalledWith({ idUser: 5 }, undefined);

    const asPro = await request(app).get("/api/sessions/me?status=booked").set(professional());
    expect(sessionRepo.listByOwner).toHaveBeenLastCalledWith({ idProfessional: 2 }, "booked");

    expect(asClient.status).toBe(200);
    expect(asPro.status).toBe(200);
    expect(asClient.body[0]).toMatchObject({ id: 99, professional: { fullName: "Laura Profesional" } });
  });

  test("el profesional solo consulta el registro de sus propias citas; el admin ve todo", async () => {
    logRepo.list.mockResolvedValue([
      { idLog: 1, idSession: 99, idProfessional: 2, actorUserId: 5, action: "booked", detail: { service: "psicología" }, createdAt: "2026-01-01 10:00:00", actorName: "Camila", actorRole: "client" },
    ]);
    professionalRepo.findByUserId.mockResolvedValue({ idProfessional: 2, idUser: 20 });

    const pro = await request(app).get("/api/activity-log?professional=999").set(professional());
    expect(logRepo.list).toHaveBeenLastCalledWith(expect.objectContaining({ idProfessional: 2 })); // ignora el filtro ajeno

    const admin = await request(app).get("/api/activity-log?professional=999").set(authHeader(1, "admin"));
    expect(logRepo.list).toHaveBeenLastCalledWith(expect.objectContaining({ idProfessional: 999 }));

    const forbidden = await request(app).get("/api/activity-log").set(client());

    expect(pro.body[0]).toMatchObject({ action: "booked", actor: { fullName: "Camila" }, detail: { service: "psicología" } });
    expect(admin.status).toBe(200);
    expect(forbidden.status).toBe(403);
  });
});
