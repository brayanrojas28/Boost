const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const appointmentController = require("../controllers/appointment.controller");

// Todos estos endpoints requieren estar autenticado
router.post("/appointments", auth, appointmentController.bookAppointment);
router.get("/appointments", auth, appointmentController.getAppointmentsByProfessionalAndDate);
router.delete("/appointments/:idAppointment", auth, appointmentController.cancelAppointment);
router.get("/appointments/me", auth, appointmentController.getMyAppointments);

module.exports = router;
