// Database helpers used by `npm run db:init`, `npm run db:migrate` and the test setup.
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const { migrateLegacy } = require("./migrate-legacy");

const DB_DIR = path.join(__dirname, "..", "database");

const readSql = (file) => fs.readFileSync(path.join(DB_DIR, file), "utf8");

// schema.sql creates/uses the "boostSoft" database; strip those lines to target DB_NAME instead.
const schemaWithoutDatabase = () =>
  readSql("schema.sql")
    .split("\n")
    .filter((line) => !/^\s*(CREATE DATABASE|USE)\b/i.test(line))
    .join("\n");

const connect = (config, database) =>
  mysql.createConnection({
    host: config.DB_HOST || "127.0.0.1",
    port: Number(config.DB_PORT) || 3306,
    user: config.DB_USER,
    password: config.DB_PASSWORD ?? "",
    database,
    multipleStatements: true,
    charset: "utf8mb4",
  });

const assertSafeName = (name) => {
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error(`Nombre de base de datos inválido: ${name}`);
};

/**
 * Creates the database (if needed) and applies schema.sql.
 * options.reset   -> drops the database first (used by tests)
 * options.migrate -> migrates a legacy database (appointments -> session, missing columns)
 * options.seed    -> loads seed.sql (fictitious demo data)
 */
const initDatabase = async (config, { reset = false, migrate = false, seed = false, log = console.log } = {}) => {
  const dbName = config.DB_NAME || "boostSoft";
  assertSafeName(dbName);

  const server = await connect(config);
  try {
    if (reset) await server.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
    await server.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await server.end();
  }

  const conn = await connect(config, dbName);
  try {
    if (migrate) await migrateLegacy(conn, { log, beforeSchema: true });
    await conn.query(schemaWithoutDatabase());
    log(`Esquema aplicado en la base de datos "${dbName}".`);
    if (migrate) await migrateLegacy(conn, { log, beforeSchema: false });
    if (seed) {
      await conn.query(readSql("seed.sql"));
      log("Datos de demostración cargados (contraseña de las cuentas demo: Demo1234).");
    }
  } finally {
    await conn.end();
  }
};

module.exports = { initDatabase, connect };
