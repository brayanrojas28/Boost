const crypto = require("crypto");
require("dotenv").config({ quiet: true });

const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";
const isTest = NODE_ENV === "test";

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) {
    throw new Error("JWT_SECRET no está definido. Configura la variable de entorno antes de iniciar en producción.");
  }
  // In development/test a random secret is generated: tokens become invalid on restart.
  jwtSecret = crypto.randomBytes(48).toString("hex");
  if (!isTest) {
    console.warn("[config] JWT_SECRET no está definido; se usa un secreto temporal (solo desarrollo).");
  }
}

const splitList = (value) =>
  (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const env = {
  NODE_ENV,
  isProduction,
  isTest,
  PORT: Number(process.env.PORT) || 8080,
  DB_HOST: process.env.DB_HOST || "127.0.0.1",
  DB_PORT: Number(process.env.DB_PORT) || 3306,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD ?? "",
  DB_NAME: process.env.DB_NAME || "boostSoft",
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "2h",
  CORS_ORIGIN: splitList(process.env.CORS_ORIGIN || "http://localhost:3000"),
  APP_URL: (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  UPLOAD_DIR: process.env.UPLOAD_DIR,
  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASSWORD: process.env.SMTP_PASSWORD || "",
  SMTP_FROM: process.env.SMTP_FROM || "BOOST <no-reply@example.com>",
};

if (!env.DB_USER) {
  throw new Error("DB_USER no está definido. Copia backend/.env.example a backend/.env y completa los datos de MySQL.");
}

module.exports = env;
