const { rateLimit } = require("express-rate-limit");
const env = require("../config/env");

const build = (windowMinutes, limit, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (req, res) => res.status(429).json({ error: message }),
  });

const loginLimiter = build(15, 10, "Demasiados intentos de inicio de sesión. Espera 15 minutos e inténtalo de nuevo.");
const registerLimiter = build(60, 20, "Demasiados registros desde esta conexión. Inténtalo más tarde.");
const passwordLimiter = build(15, 5, "Demasiadas solicitudes de recuperación. Espera 15 minutos e inténtalo de nuevo.");
const contactLimiter = build(60, 10, "Has enviado demasiados mensajes. Inténtalo más tarde.");

module.exports = { loginLimiter, registerLimiter, passwordLimiter, contactLimiter };
