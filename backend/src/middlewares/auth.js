const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { unauthorized, forbidden } = require("../utils/AppError");

// Reads "Authorization: Bearer <token>" and returns the decoded payload, or null.
const readToken = (req) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
};

const decode = (token) => {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    return null;
  }
};

// Requires a valid token. Sets req.user = { idUser, role }.
const auth = (req, res, next) => {
  const token = readToken(req);
  if (!token) return next(unauthorized());

  const payload = decode(token);
  if (!payload) return next(unauthorized("Tu sesión expiró o no es válida. Inicia sesión de nuevo."));

  req.user = { idUser: payload.idUser, role: payload.role };
  next();
};

// Same as auth, but continues without user if there is no (valid) token.
const optionalAuth = (req, res, next) => {
  const token = readToken(req);
  const payload = token ? decode(token) : null;
  if (payload) req.user = { idUser: payload.idUser, role: payload.role };
  next();
};

// Restricts a route to the given roles. Use after auth.
const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };

const signToken = (user) =>
  jwt.sign({ idUser: user.idUser, role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

module.exports = auth;
module.exports.auth = auth;
module.exports.optionalAuth = optionalAuth;
module.exports.requireRole = requireRole;
module.exports.signToken = signToken;
