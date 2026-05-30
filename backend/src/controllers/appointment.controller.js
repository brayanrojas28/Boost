const appointmentService = require("../services/appointment.service");

// Reservar cita
exports.bookAppointment = async (req, res) => {
  try {
    const { idProfessional, date, time } = req.body;
    const idClient = req.users.idUser; // ID del cliente logueado

    if (idClient === parseInt(idProfessional)) {
      return res.status(400).json({ error: "No puedes agendar una cita contigo mismo." });
    }

    const appointment = await appointmentService.bookAppointment({
      idProfessional: parseInt(idProfessional),
      idClient,
      date,
      time
    });

    res.status(201).json({ message: "Cita agendada correctamente", appointment });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Obtener citas por profesional y fecha
exports.getAppointmentsByProfessionalAndDate = async (req, res) => {
  try {
    const { idProfessional, date } = req.query;
    if (!idProfessional || !date) {
      return res.status(400).json({ error: "idProfessional y date son requeridos como parámetros de consulta." });
    }

    const appointments = await appointmentService.getAppointmentsByProfessionalAndDate(
      parseInt(idProfessional),
      date
    );

    res.status(200).json(appointments);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Cancelar una cita
exports.cancelAppointment = async (req, res) => {
  try {
    const { idAppointment } = req.params;
    const idUser = req.users.idUser; // ID del usuario logueado

    const result = await appointmentService.cancelAppointment(parseInt(idAppointment), idUser);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Obtener mis citas (para el cliente o el profesional)
exports.getMyAppointments = async (req, res) => {
  try {
    const idUser = req.users.idUser;
    const role = req.users.role; // 'client' o 'professional'

    let appointments = [];
    if (role === "professional") {
      appointments = await appointmentService.getProfessionalAppointments(idUser);
    } else {
      appointments = await appointmentService.getClientAppointments(idUser);
    }

    res.status(200).json(appointments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
