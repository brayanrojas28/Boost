const fs = require("fs");
const multer = require("multer");
const logger = require("../utils/logger");

// 404 for unknown API routes.
const notFoundHandler = (req, res) => {
  res.status(404).json({ error: "La ruta solicitada no existe." });
};

// Global error handler. Every error response has the shape { error: "mensaje en español" }.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // If the request uploaded a file and then failed, discard the file.
  if (req.file && req.file.path) fs.promises.unlink(req.file.path).catch(() => {});

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "La imagen no debe superar 5 MB."
        : "No se pudo procesar el archivo enviado.";
    return res.status(400).json({ error: message });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El cuerpo de la solicitud no es un JSON válido." });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "La solicitud es demasiado grande." });
  }

  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "El registro ya existe." });
  }

  if (err.expose && err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  logger.error(err);
  return res.status(500).json({ error: "Ocurrió un error interno. Intenta de nuevo más tarde." });
};

module.exports = { errorHandler, notFoundHandler };
