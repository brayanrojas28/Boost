const express = require("express");
const { auth, optionalAuth, requireRole } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const schemas = require("../validators/resource.schemas");
const controller = require("../controllers/resource.controller");

const router = express.Router();

// ---- Marketplace ---------------------------------------------------------------------------
router.get("/resources", validate({ query: schemas.resourcesQuery }), controller.listResources);
// Fixed paths go before "/resources/:id".
router.get("/resources/mine", auth, requireRole("professional"), controller.listMyResources);
router.get("/resources/acquired", auth, requireRole("client"), controller.listAcquiredResources);
router.get("/resources/:id", optionalAuth, validate({ params: schemas.idParams() }), controller.getResource);

router.post("/resources", auth, requireRole("professional"), validate({ body: schemas.resourceBody }), controller.createResource);
router.put(
  "/resources/:id",
  auth,
  requireRole("professional"),
  validate({ params: schemas.idParams(), body: schemas.resourceBody }),
  controller.updateResource
);
router.delete("/resources/:id", auth, requireRole("professional"), validate({ params: schemas.idParams() }), controller.deleteResource);
router.post(
  "/resources/:id/acquire",
  auth,
  requireRole("client"),
  validate({ params: schemas.idParams() }),
  controller.acquireResource
);

// ---- Simulated payments (demo mode) ----------------------------------------------------------
router.post("/payments/checkout", auth, requireRole("client"), validate({ body: schemas.checkout }), controller.checkout);
router.get("/payments/me", auth, requireRole("client"), controller.listMyPayments);

module.exports = router;
