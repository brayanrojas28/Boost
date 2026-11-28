// Error with an HTTP status and a user-facing message (in Spanish).
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

const badRequest = (msg) => new AppError(400, msg);
const unauthorized = (msg = "Debes iniciar sesión para continuar.") => new AppError(401, msg);
const forbidden = (msg = "No tienes permiso para realizar esta acción.") => new AppError(403, msg);
const notFound = (msg = "Recurso no encontrado.") => new AppError(404, msg);
const conflict = (msg) => new AppError(409, msg);

module.exports = { AppError, badRequest, unauthorized, forbidden, notFound, conflict };
