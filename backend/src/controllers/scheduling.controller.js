const availabilityService = require("../services/availability.service");
const sessionService = require("../services/session.service");
const logService = require("../services/log.service");

// ---- Availability ----------------------------------------------------------

exports.listAvailability = async (req, res) => {
  res.json(await availabilityService.listByDate(req.valid.query, req.user));
};

exports.listAvailabilityDays = async (req, res) => {
  res.json(await availabilityService.listDays(req.valid.query, req.user));
};

exports.createAvailability = async (req, res) => {
  const slots = await availabilityService.createSlots(req.user, req.body);
  res.status(201).json({ message: `Se publicaron ${slots.length} horario(s).`, slots });
};

exports.updateAvailability = async (req, res) => {
  res.json(await availabilityService.setSlotStatus(req.user, req.valid.params.id, req.body.status));
};

exports.deleteAvailability = async (req, res) => {
  res.json(await availabilityService.removeSlot(req.user, req.valid.params.id));
};

// ---- Sessions (appointments) ----------------------------------------------

exports.bookSession = async (req, res) => {
  const session = await sessionService.book(req.user, req.body);
  res.status(201).json({ message: "Cita agendada correctamente.", session });
};

exports.listMySessions = async (req, res) => {
  res.json(await sessionService.listMine(req.user, req.valid.query));
};

exports.rescheduleSession = async (req, res) => {
  const session = await sessionService.reschedule(req.user, req.valid.params.id, req.body);
  res.json({ message: "La cita fue reprogramada.", session });
};

exports.cancelSession = async (req, res) => {
  const session = await sessionService.cancel(req.user, req.valid.params.id);
  res.json({ message: "La cita fue cancelada.", session });
};

exports.completeSession = async (req, res) => {
  const session = await sessionService.complete(req.user, req.valid.params.id);
  res.json({ message: "La cita se marcó como realizada.", session });
};

// ---- Activity log ----------------------------------------------------------

exports.listActivityLog = async (req, res) => {
  res.json(await logService.list(req.user, req.valid.query));
};
