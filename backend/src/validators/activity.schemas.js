const { z, id, idParams, dateString, requiredText, optionalText, emptyToUndefined } = require("./common");

const optionalDate = z.preprocess(emptyToUndefined, dateString("La fecha límite").optional());

const createActivity = z.object({
  idUser: id("El cliente"),
  idSession: z.preprocess(emptyToUndefined, id("La cita").optional()),
  title: requiredText("El título", { min: 3, max: 150 }),
  description: optionalText("La descripción", 2000),
  dueDate: optionalDate,
});

const updateActivity = z.object({
  title: requiredText("El título", { min: 3, max: 150 }),
  description: optionalText("La descripción", 2000),
  dueDate: optionalDate,
});

const activityStatus = z.object({
  status: z.enum(["pending", "done"], { error: "El estado debe ser «pendiente» o «realizada»." }),
});

const activitiesQuery = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(["pending", "done"], { error: "Estado no válido." }).optional()),
});

module.exports = { idParams, createActivity, updateActivity, activityStatus, activitiesQuery };
