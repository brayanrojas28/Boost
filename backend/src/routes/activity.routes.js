const express = require("express");
const { auth, requireRole } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const schemas = require("../validators/activity.schemas");
const controller = require("../controllers/activity.controller");

const router = express.Router();

router.use("/activities", auth);

// Clients see the activities they received; professionals see the ones they assigned.
router.get(
  "/activities/me",
  requireRole("client", "professional"),
  validate({ query: schemas.activitiesQuery }),
  controller.listMyActivities
);
router.get("/activities/clients", requireRole("professional"), controller.listClients);
router.post("/activities", requireRole("professional"), validate({ body: schemas.createActivity }), controller.createActivity);
router.patch(
  "/activities/:id/status",
  requireRole("client", "professional"),
  validate({ params: schemas.idParams(), body: schemas.activityStatus }),
  controller.changeStatus
);
router.patch(
  "/activities/:id",
  requireRole("professional"),
  validate({ params: schemas.idParams(), body: schemas.updateActivity }),
  controller.updateActivity
);
router.delete("/activities/:id", requireRole("professional"), validate({ params: schemas.idParams() }), controller.deleteActivity);

module.exports = router;
