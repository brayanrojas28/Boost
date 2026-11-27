const env = require("./src/config/env");
const db = require("./src/config/db");
const { app } = require("./src/app");
const logger = require("./src/utils/logger");

const start = async () => {
  try {
    await db.query("SELECT 1");
    logger.info(`Conectado a MySQL (BD: ${env.DB_NAME}).`);
  } catch (err) {
    logger.error(
      `No se pudo conectar a MySQL (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}): ${err.message}. ` +
        "Revisa las variables DB_* y que la base de datos exista (npm run db:init)."
    );
  }

  app.listen(env.PORT, () => {
    logger.info(`Servidor BOOST escuchando en el puerto ${env.PORT} (${env.NODE_ENV}).`);
  });
};

start();
