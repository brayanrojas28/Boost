const express = require("express");
const { auth, requireRole } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { uploadProfileImage } = require("../middlewares/upload");
const { idParams } = require("../validators/common");
const { clientProfile } = require("../validators/profile.schemas");
const controller = require("../controllers/user.controller");

const router = express.Router();

router.get("/users/me", auth, controller.getMe);
router.get("/users/:idUser", auth, validate({ params: idParams("idUser") }), controller.getUserById);

// The user id always comes from the token, never from the body.
router.post(
  "/register/client",
  auth,
  requireRole("client"),
  uploadProfileImage,
  validate({ body: clientProfile }),
  controller.updateClientProfile
);

module.exports = router;
