const mysql = require("mysql2/promise");
const env = require("./env");

// MySQL connection pool. Tables are created with database/schema.sql (never at startup).
const db = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Return DATE/TIME/DATETIME columns as strings ("YYYY-MM-DD", "HH:mm:ss") to avoid timezone shifts.
  dateStrings: true,
  charset: "utf8mb4",
});

module.exports = db;
