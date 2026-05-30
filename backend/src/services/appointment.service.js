const appointmentRepo = require("../repositories/appointment.repository");

// Reservar cita
const bookAppointment = async ({ idProfessional, idClient, date, time }) => {
  if (!idProfessional || !idClient || !date || !time) {
    throw new Error("Todos los campos (idProfessional, idClient, date, time) son requeridos.");
  }

  // Verificar si el horario ya está reservado por este profesional
  const existingAppointment = await appointmentRepo.findActiveSlot(idProfessional, date, time);
  if (existingAppointment) {
    throw new Error("El horario seleccionado ya se encuentra reservado.");
  }

  return await appointmentRepo.create({ idProfessional, idClient, date, time });
};

// Obtener citas de un profesional para un día
const getAppointmentsByProfessionalAndDate = async (idProfessional, date) => {
  if (!idProfessional || !date) {
    throw new Error("idProfessional y date son requeridos.");
  }
  return await appointmentRepo.findByProfessionalAndDate(idProfessional, date);
};

// Cancelar una cita
const cancelAppointment = async (idAppointment, requestUserId) => {
  const appointment = await appointmentRepo.findById(idAppointment);
  if (!appointment) {
    throw new Error("Cita no encontrada.");
  }

  // Verificar que el usuario que cancela sea el cliente que la agendó o el profesional asignado
  if (appointment.idClient !== requestUserId && appointment.idProfessional !== requestUserId) {
    throw new Error("No tienes autorización para cancelar esta cita.");
  }

  await appointmentRepo.deleteById(idAppointment);
  return { message: "Cita cancelada con éxito." };
};

// Obtener todas las citas del cliente
const getClientAppointments = async (idClient) => {
  return await appointmentRepo.findByClient(idClient);
};

// Obtener todas las citas del profesional
const getProfessionalAppointments = async (idProfessional) => {
  return await appointmentRepo.findByProfessional(idProfessional);
};

module.exports = {
  bookAppointment,
  getAppointmentsByProfessionalAndDate,
  cancelAppointment,
  getClientAppointments,
  getProfessionalAppointments
};
