#!/usr/bin/env node
// Usage:
//   npm run db:init                 -> create the database (DB_NAME) and apply schema.sql
//   npm run db:init -- --seed       -> also load fictitious demo data
//   npm run db:migrate              -> migrate an existing legacy "boostSoft" database
require("dotenv").config({ quiet: true });
const { initDatabase } = require("./db-tools");

const args = process.argv.slice(2);

if (!process.env.DB_USER) {
  console.error("Falta DB_USER. Copia backend/.env.example a backend/.env y completa los datos de MySQL.");
  process.exit(1);
}

initDatabase(process.env, {
  seed: args.includes("--seed"),
  migrate: args.includes("--migrate"),
})
  .then(() => {
    console.log("Listo.");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Error al inicializar la base de datos:", err.message);
    process.exit(1);
  });
