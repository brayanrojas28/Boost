const express = require("express");
const { auth, optionalAuth, requireRole } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { uploadProfileImage } = require("../middlewares/upload");
const { z, idParams, emptyToUndefined } = require("../validators/common");
const { professionalProfile, PROFESSIONS } = require("../validators/profile.schemas");
const controller = require("../controllers/professional.controller");

const router = express.Router();

const listQuery = z.object({
  verified: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()).transform((v) => v === "true"),
  profession: z.preprocess(emptyToUndefined, z.enum(PROFESSIONS, { error: "Profesión no válida." }).optional()),
  q: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
});

// The user id always comes from the token, never from the body.
router.post(
  "/register/professional",
  auth,
  requireRole("professional"),
  uploadProfileImage,
  validate({ body: professionalProfile }),
  controller.updateProfessionalProfile
);

router.get("/professionals", validate({ query: listQuery }), controller.listProfessionals);
router.get("/professionals/user/:id", optionalAuth, validate({ params: idParams() }), controller.getProfessional);
router.get("/professionals/:id", optionalAuth, validate({ params: idParams() }), controller.getProfessional);

module.exports = router;
