const { z, requiredText, optionalText, adultBirthDate, phone, stringArray } = require("./common");

const PROFESSIONS = ["psicología", "terapia", "finanzas", "educativo", "laboral", "coach", "otro"];

const contactFields = {
  phoneNumber: phone,
  city: requiredText("La ciudad", { max: 80 }),
  address: optionalText("La dirección", 200),
  birthDate: adultBirthDate,
};

const clientProfile = z.object({
  ...contactFields,
  occupation: optionalText("La ocupación", 120),
  bio: optionalText("La descripción", 1000),
});

const professionalProfile = z.object({
  ...contactFields,
  bio: requiredText("El perfil profesional", { min: 20, max: 2000 }),
  profession: z.enum(PROFESSIONS, { error: "Selecciona una profesión válida." }),
  experience: z.coerce
    .number({ error: "Los años de experiencia deben ser un número." })
    .int("Los años de experiencia deben ser un número entero.")
    .min(0, "Los años de experiencia no pueden ser negativos.")
    .max(60, "Los años de experiencia no son válidos."),
  professionalLicense: requiredText("La tarjeta profesional o licencia", { min: 3, max: 60 }),
  languages: stringArray("Idiomas"),
  softSkills: stringArray("Habilidades"),
});

module.exports = { PROFESSIONS, clientProfile, professionalProfile };
