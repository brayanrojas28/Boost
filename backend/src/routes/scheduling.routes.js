const express = require("express");
const { auth, optionalAuth, requireRole } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const schemas = require("../validators/scheduling.schemas");
const controller = require("../controllers/scheduling.controller");

const router = express.Router();

// ---- Availability: public to read (only bookable slots), professional to manage --------
router.get("/availability", optionalAuth, validate({ query: schemas.availabilityQuery }), controller.listAvailability);
router.get("/availability/days", optionalAuth, validate({ query: schemas.daysQuery }), controller.listAvailabilityDays);
router.post(
  "/availability",
  auth,
  requireRole("professional"),
  validate({ body: schemas.createAvailability }),
  controller.createAvailability
);
router.patch(
  "/availability/:id",
  auth,
  requireRole("professional"),
  validate({ params: schemas.idParams(), body: schemas.updateAvailability }),
  controller.updateAvailability
);
router.delete(
  "/availability/:id",
  auth,
  requireRole("professional"),
  validate({ params: schemas.idParams() }),
  controller.deleteAvailability
);

// ---- Sessions ---------------------------------------------------------------------------
router.post("/sessions", auth, requireRole("client"), validate({ body: schemas.bookSession }), controller.bookSession);
router.get(
  "/sessions/me",
  auth,
  requireRole("client", "professional"),
  validate({ query: schemas.sessionsQuery }),
  controller.listMySessions
);
router.post(
  "/sessions/:id/reschedule",
  auth,
  requireRole("client", "professional"),
  validate({ params: schemas.idParams(), body: schemas.rescheduleSession }),
  controller.rescheduleSession
);
router.post(
  "/sessions/:id/cancel",
  auth,
  requireRole("client", "professional"),
  validate({ params: schemas.idParams() }),
  controller.cancelSession
);
router.post(
  "/sessions/:id/complete",
  auth,
  requireRole("professional"),
  validate({ params: schemas.idParams() }),
  controller.completeSession
);

// ---- Activity log (who booked what, when) -------------------------------------------------
router.get(
  "/activity-log",
  auth,
  requireRole("professional", "admin"),
  validate({ query: schemas.logQuery }),
  controller.listActivityLog
);

module.exports = router;
