const mysql = require("mysql2/promise");
require("dotenv").config();

// CONEXION A LA BASE DE DATOS MySQL
const db = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: process.env.DB_PORT || "3306",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "123456",
  database: process.env.DB_NAME || "boostSoft",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Verificar la conexión a la base de datos y crear tablas
(async () => {
  try {
    const connection = await db.getConnection();
    console.log("Conectado a MySQL (BD: boostSoft)");
    
    // Crear la tabla appointments si no existe
    await connection.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        idAppointment INT AUTO_INCREMENT PRIMARY KEY,
        idProfessional INT NOT NULL,
        idClient INT NOT NULL,
        date VARCHAR(10) NOT NULL,
        time VARCHAR(5) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'booked',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (idProfessional) REFERENCES users(idUser) ON DELETE CASCADE,
        FOREIGN KEY (idClient) REFERENCES users(idUser) ON DELETE CASCADE
      )
    `);
    console.log("Tabla 'appointments' verificada/creada correctamente.");
    
    connection.release();
  } catch (err) {
    console.log("Error al conectar o inicializar MySQL:", err);
  }
})();

module.exports = db;