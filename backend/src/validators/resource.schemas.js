const { z, id, idParams, requiredText, emptyToUndefined } = require("./common");

const RESOURCE_CATEGORIES = ["Salud mental", "Finanzas", "Educación", "Desarrollo profesional", "Bienestar", "Otro"];

const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const resourceBody = z.object({
  title: requiredText("El título", { min: 3, max: 150 }),
  description: requiredText("La descripción", { min: 10, max: 2000 }),
  url: z
    .string({ error: "El enlace del recurso es obligatorio." })
    .trim()
    .max(500, "El enlace no puede superar 500 caracteres.")
    .refine(isHttpUrl, "El enlace debe ser una dirección válida que comience con http:// o https://"),
  category: z.enum(RESOURCE_CATEGORIES, { error: "Selecciona una categoría válida." }),
  price: z.coerce
    .number({ error: "El precio debe ser un número." })
    .min(0, "El precio no puede ser negativo.")
    .max(10000000, "El precio es demasiado alto.")
    .default(0),
});

const resourcesQuery = z.object({
  category: z.preprocess(emptyToUndefined, z.enum(RESOURCE_CATEGORIES, { error: "Categoría no válida." }).optional()),
  q: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  professional: z.preprocess(emptyToUndefined, id("El profesional").optional()),
});

const checkout = z.object({ idResource: id("El recurso") });

module.exports = { RESOURCE_CATEGORIES, idParams, resourceBody, resourcesQuery, checkout };
