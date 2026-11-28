const contactRepo = require("../repositories/contact.repository");
const professionalRepo = require("../repositories/professional.repository");
const { toMessage } = require("../utils/mappers");
const { forbidden, notFound } = require("../utils/AppError");

// Saves a message for the BOOST team or for a professional.
const send = async (requester, data) => {
  let idProfessional = null;
  if (data.professional) {
    const professional = await professionalRepo.findByUserId(data.professional);
    if (!professional || professional.verificationStatus === "rejected") throw notFound("Profesional no encontrado.");
    idProfessional = professional.idProfessional;
  }
  await contactRepo.create({
    idSender: requester ? requester.idUser : null,
    idProfessional,
    name: data.name,
    email: data.email,
    subject: data.subject,
    message: data.message,
  });
  return { message: "Tu mensaje fue enviado correctamente. Te responderemos pronto." };
};

// Inbox: a professional reads their messages; an administrator reads the team's messages.
const inbox = async (user) => {
  if (user.role === "admin") return (await contactRepo.listInbox({ team: true })).map(toMessage);
  const professional = await professionalRepo.findByUserId(user.idUser);
  if (!professional) return [];
  return (await contactRepo.listInbox({ idProfessional: professional.idProfessional })).map(toMessage);
};

const markRead = async (user, idMessage) => {
  const message = await contactRepo.findById(idMessage);
  if (!message) throw notFound("El mensaje no existe.");

  let allowed = false;
  if (user.role === "admin") {
    allowed = message.idProfessional === null;
  } else {
    const professional = await professionalRepo.findByUserId(user.idUser);
    allowed = Boolean(professional && professional.idProfessional === message.idProfessional);
  }
  if (!allowed) throw forbidden("No tienes permiso para ver este mensaje.");

  await contactRepo.markRead(idMessage);
  return { id: idMessage, status: "read" };
};

module.exports = { send, inbox, markRead };
