const express = require("express");
const validate = require("../middlewares/validate");
const { loginLimiter, registerLimiter, passwordLimiter } = require("../middlewares/rateLimit");
const schemas = require("../validators/auth.schemas");
const controller = require("../controllers/auth.controller");

const router = express.Router();

router.post("/register", registerLimiter, validate({ body: schemas.register }), controller.register);
router.post("/login", loginLimiter, validate({ body: schemas.login }), controller.login);
router.post("/forgot-password", passwordLimiter, validate({ body: schemas.forgotPassword }), controller.forgotPassword);
router.post("/reset-password", passwordLimiter, validate({ body: schemas.resetPassword }), controller.resetPassword);

module.exports = router;
