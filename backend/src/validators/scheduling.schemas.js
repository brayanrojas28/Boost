const { z, id, idParams, dateString, timeString, optionalText, emptyToUndefined } = require("./common");

const SESSION_STATUSES = ["booked", "completed", "cancelled"];

// GET /api/availability?professional=<idUser>&date=YYYY-MM-DD
const availabilityQuery = z.object({
  professional: id("El profesional"),
  date: dateString("La fecha"),
});

const daysQuery = z.object({ professional: id("El profesional") });

// POST /api/availability: creates consecutive slots between startTime and endTime.
const createAvailability = z
  .object({
    date: dateString("La fecha"),
    startTime: timeString("La hora de inicio"),
    endTime: timeString("La hora de fin"),
    slotMinutes: z.coerce
      .number({ error: "La duración de cada sesión no es válida." })
      .refine((value) => [30, 45, 60, 90].includes(value), "La duración debe ser de 30, 45, 60 o 90 minutos.")
      .default(60),
  })
  .refine((value) => value.endTime > value.startTime, {
    message: "La hora de fin debe ser posterior a la hora de inicio.",
    path: ["endTime"],
  });

const updateAvailability = z.object({
  status: z.enum(["available", "blocked"], { error: "El estado debe ser «disponible» o «bloqueado»." }),
});

const bookSession = z.object({
  idAvailability: id("El horario"),
  service: optionalText("El servicio", 150),
});

const rescheduleSession = z.object({ idAvailability: id("El nuevo horario") });

const sessionsQuery = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(SESSION_STATUSES, { error: "Estado de cita no válido." }).optional()),
});

const logQuery = z.object({
  action: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
  professional: z.preprocess(emptyToUndefined, id("El profesional").optional()),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

module.exports = {
  idParams,
  availabilityQuery,
  daysQuery,
  createAvailability,
  updateAvailability,
  bookSession,
  rescheduleSession,
  sessionsQuery,
  logQuery,
};
