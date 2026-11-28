const { z } = require("zod");
const { isValidCalendarDate, ageFrom } = require("../utils/dates");

// Empty strings (common in multipart forms) are treated as "not provided".
const emptyToUndefined = (value) => (typeof value === "string" && value.trim() === "" ? undefined : value);

const requiredText = (label, { min = 1, max = 255 } = {}) =>
  z
    .string({ error: `${label} es obligatorio.` })
    .trim()
    .min(min, min > 1 ? `${label} debe tener al menos ${min} caracteres.` : `${label} es obligatorio.`)
    .max(max, `${label} no puede superar ${max} caracteres.`);

const optionalText = (label, max = 255) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().max(max, `${label} no puede superar ${max} caracteres.`).optional()
  );

const email = z
  .string({ error: "El correo electrónico es obligatorio." })
  .trim()
  .toLowerCase()
  .pipe(z.email("El correo electrónico no es válido."))
  .pipe(z.string().max(160, "El correo electrónico es demasiado largo."));

const password = z
  .string({ error: "La contraseña es obligatoria." })
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(72, "La contraseña no puede superar 72 caracteres.");

const dateString = (label = "La fecha") =>
  z
    .string({ error: `${label} es obligatoria.` })
    .trim()
    .refine(isValidCalendarDate, `${label} debe tener el formato AAAA-MM-DD y ser una fecha válida.`);

const timeString = (label = "La hora") =>
  z
    .string({ error: `${label} es obligatoria.` })
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, `${label} debe tener el formato HH:mm (24 horas).`);

const adultBirthDate = dateString("La fecha de nacimiento").refine(
  (value) => ageFrom(value) >= 18,
  "Debes ser mayor de edad (18 años o más) para registrarte."
).refine((value) => ageFrom(value) <= 110, "La fecha de nacimiento no es válida.");

const phone = z
  .string({ error: "El teléfono es obligatorio." })
  .trim()
  .regex(/^[0-9+()\s-]{7,20}$/, "El teléfono debe tener entre 7 y 20 dígitos.");

const id = (label = "El identificador") =>
  z.coerce.number({ error: `${label} no es válido.` }).int(`${label} no es válido.`).positive(`${label} no es válido.`);

const idParams = (name = "id") => z.object({ [name]: id() });

// Accepts an array or a JSON string with an array (multipart forms).
const stringArray = (label, maxItems = 10) =>
  z.preprocess(
    (value) => {
      if (value === undefined || value === "") return [];
      if (typeof value === "string") {
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      }
      return value;
    },
    z
      .array(z.string().trim().min(1).max(40), { error: `${label} no tiene un formato válido.` })
      .max(maxItems, `${label}: máximo ${maxItems} elementos.`)
  );

module.exports = {
  z,
  emptyToUndefined,
  requiredText,
  optionalText,
  email,
  password,
  dateString,
  timeString,
  adultBirthDate,
  phone,
  id,
  idParams,
  stringArray,
};
