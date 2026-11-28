const { z, id, idParams, email, requiredText, optionalText, emptyToUndefined } = require("./common");

const sendMessage = z.object({
  name: requiredText("El nombre", { min: 2, max: 120 }),
  email,
  subject: optionalText("El asunto", 150),
  message: requiredText("El mensaje", { min: 10, max: 2000 }),
  // User id of the professional that should receive the message (omit to write to the BOOST team).
  professional: z.preprocess(emptyToUndefined, id("El profesional").optional()),
});

module.exports = { idParams, sendMessage };
