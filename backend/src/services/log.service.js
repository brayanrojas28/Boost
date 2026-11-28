const logRepo = require("../repositories/log.repository");
const professionalRepo = require("../repositories/professional.repository");
const { toLogEntry } = require("../utils/mappers");

// Activity log. Professionals see their own entries; administrators see all (optionally filtered).
const list = async (user, { action, professional, limit, offset }) => {
  let idProfessional = professional;
  if (user.role === "professional") {
    const own = await professionalRepo.findByUserId(user.idUser);
    if (!own) return [];
    idProfessional = own.idProfessional;
  }
  const rows = await logRepo.list({ idProfessional, action, limit, offset });
  return rows.map(toLogEntry);
};

module.exports = { list };
