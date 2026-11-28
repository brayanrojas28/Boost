const express = require("express");
const { auth, optionalAuth, requireRole } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { contactLimiter } = require("../middlewares/rateLimit");
const schemas = require("../validators/contact.schemas");
const controller = require("../controllers/contact.controller");

const router = express.Router();

// Public: anyone can write to the team or to a professional.
router.post("/contact", contactLimiter, optionalAuth, validate({ body: schemas.sendMessage }), controller.sendMessage);

// Inbox (professionals: their messages; administrators: messages to the team).
router.get("/messages", auth, requireRole("professional", "admin"), controller.listMessages);
router.patch(
  "/messages/:id/read",
  auth,
  requireRole("professional", "admin"),
  validate({ params: schemas.idParams() }),
  controller.markRead
);

module.exports = router;
