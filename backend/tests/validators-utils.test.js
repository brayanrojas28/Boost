const { isPast, ageFrom, isValidCalendarDate, addDays, todayString, toMinutes, fromMinutes } = require("../src/utils/dates");
const { clientProfile, professionalProfile } = require("../src/validators/profile.schemas");
const { register } = require("../src/validators/auth.schemas");
const { createAvailability } = require("../src/validators/scheduling.schemas");

describe("utils/dates", () => {
  test("isPast compara fecha y hora", () => {
    const now = new Date(2026, 5, 15, 10, 30); // 15-jun-2026 10:30
    expect(isPast("2026-06-14", "23:00", now)).toBe(true);
    expect(isPast("2026-06-15", "10:00", now)).toBe(true);
    expect(isPast("2026-06-15", "10:30", now)).toBe(true); // empezando ahora ya no es reservable
    expect(isPast("2026-06-15", "11:00", now)).toBe(false);
    expect(isPast("2026-06-16", "00:00", now)).toBe(false);
  });

  test("valida fechas de calendario reales", () => {
    expect(isValidCalendarDate("2026-02-28")).toBe(true);
    expect(isValidCalendarDate("2026-02-30")).toBe(false);
    expect(isValidCalendarDate("28/02/2026")).toBe(false);
  });

  test("calcula la edad y suma días", () => {
    expect(ageFrom("2000-06-15", new Date(2026, 5, 14))).toBe(25);
    expect(ageFrom("2000-06-15", new Date(2026, 5, 15))).toBe(26);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(todayString(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  test("convierte horas a minutos y viceversa", () => {
    expect(toMinutes("09:30:00")).toBe(570);
    expect(fromMinutes(570)).toBe("09:30");
  });
});

describe("validadores", () => {
  const adultBirth = "1995-03-10";

  test("los perfiles exigen mayoría de edad", () => {
    const base = { phoneNumber: "3001234567", city: "Medellín" };
    expect(clientProfile.safeParse({ ...base, birthDate: adultBirth }).success).toBe(true);
    const minor = clientProfile.safeParse({ ...base, birthDate: addDays(todayString(), -365 * 10) });
    expect(minor.success).toBe(false);
    expect(minor.error.issues[0].message).toMatch(/mayor de edad/i);
  });

  test("el perfil profesional exige profesión válida y licencia", () => {
    const base = {
      phoneNumber: "3001234567",
      city: "Medellín",
      birthDate: adultBirth,
      bio: "Psicóloga con experiencia en manejo del estrés.",
      profession: "psicología",
      experience: "5",
      professionalLicense: "TP-12345",
      languages: '["Español"]',
      softSkills: [],
    };
    const ok = professionalProfile.safeParse(base);
    expect(ok.success).toBe(true);
    expect(ok.data.languages).toEqual(["Español"]); // acepta JSON de formularios multipart
    expect(professionalProfile.safeParse({ ...base, profession: "astrología" }).success).toBe(false);
    expect(professionalProfile.safeParse({ ...base, professionalLicense: "" }).success).toBe(false);
  });

  test("el registro solo admite roles cliente o profesional y contraseñas de 8+ caracteres", () => {
    const base = { userName: "1234567890", fullName: "Ana Prueba", email: "ANA@Example.com", password: "Clave1234", role: "client" };
    const ok = register.safeParse(base);
    expect(ok.success).toBe(true);
    expect(ok.data.email).toBe("ana@example.com"); // normaliza el correo
    expect(register.safeParse({ ...base, role: "admin" }).success).toBe(false);
    expect(register.safeParse({ ...base, password: "1234567" }).success).toBe(false);
  });

  test("la disponibilidad usa 60 minutos por defecto y exige fin posterior al inicio", () => {
    const ok = createAvailability.safeParse({ date: "2030-01-10", startTime: "09:00", endTime: "12:00" });
    expect(ok.success).toBe(true);
    expect(ok.data.slotMinutes).toBe(60);
    expect(createAvailability.safeParse({ date: "2030-01-10", startTime: "12:00", endTime: "09:00" }).success).toBe(false);
    expect(createAvailability.safeParse({ date: "2030-01-10", startTime: "09:00", endTime: "12:00", slotMinutes: 25 }).success).toBe(false);
  });
});
