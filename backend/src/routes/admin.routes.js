const express = require("express");
const { auth, requireRole } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { z, idParams, emptyToUndefined, requiredText } = require("../validators/common");
const controller = require("../controllers/admin.controller");

const router = express.Router();

const listQuery = z.object({
  status: z.preprocess(
    emptyToUndefined,
    z.enum(["pending", "verified", "rejected"], { error: "Estado de verificación no válido." }).optional()
  ),
});

const rejectBody = z.object({
  reason: requiredText("El motivo del rechazo", { min: 10, max: 500 }),
});

// Everything under /admin requires an administrator.
router.use("/admin", auth, requireRole("admin"));

router.get("/admin/professionals", validate({ query: listQuery }), controller.listProfessionals);
router.post("/admin/professionals/:id/verify", validate({ params: idParams() }), controller.verify);
router.post(
  "/admin/professionals/:id/reject",
  validate({ params: idParams(), body: rejectBody }),
  controller.reject
);

module.exports = router;
