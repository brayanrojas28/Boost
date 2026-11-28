// Migration from the legacy schema (tables created by hand + "appointments" created at startup)
// to the current schema. Safe to run several times.
//
// What it does:
//  1. Adds the missing columns to users (resetToken, resetTokenExp, createdAt, ...) and normalizes role.
//  2. Adds the credential verification columns to professional (existing professionals stay "pending").
//  3. Moves every row of "appointments" to availability + session (past ones become "completed")
//     and renames the old table to "appointments_legacy_backup" (data is not deleted).

const tableExists = async (conn, table) => {
  const [rows] = await conn.query(
    "SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
    [table]
  );
  return rows[0].n > 0;
};

const columnInfo = async (conn, table, column) => {
  const [rows] = await conn.query(
    "SELECT DATA_TYPE AS type FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    [table, column]
  );
  return rows[0] || null;
};

const indexExists = async (conn, table, index) => {
  const [rows] = await conn.query(
    "SELECT COUNT(*) AS n FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?",
    [table, index]
  );
  return rows[0].n > 0;
};

const addColumn = async (conn, table, column, ddl, log) => {
  if (await columnInfo(conn, table, column)) return;
  await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${ddl}`);
  log(`  + ${table}.${column}`);
};

const migrateUsers = async (conn, log) => {
  if (!(await tableExists(conn, "users"))) return;
  log("Migrando tabla users...");
  await addColumn(conn, "users", "role", "VARCHAR(20) NOT NULL DEFAULT 'client'", log);
  for (const [col, ddl] of [
    ["phoneNumber", "VARCHAR(20) NULL"],
    ["city", "VARCHAR(80) NULL"],
    ["address", "VARCHAR(200) NULL"],
    ["birthDate", "DATE NULL"],
    ["occupation", "VARCHAR(120) NULL"],
    ["bio", "TEXT NULL"],
    ["profileImage", "VARCHAR(255) NULL"],
    ["resetToken", "CHAR(64) NULL"],
    ["resetTokenExp", "DATETIME NULL"],
    ["createdAt", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"],
  ]) {
    await addColumn(conn, "users", col, ddl, log);
  }

  if (await tableExists(conn, "professional")) {
    await conn.query("UPDATE users SET role = 'professional' WHERE idUser IN (SELECT idUser FROM professional) AND role <> 'admin'");
  }
  await conn.query("UPDATE users SET role = 'client' WHERE role IS NULL OR role NOT IN ('client','professional','admin')");
  await conn.query("ALTER TABLE users MODIFY role ENUM('client','professional','admin') NOT NULL DEFAULT 'client'");

  const birth = await columnInfo(conn, "users", "birthDate");
  if (birth && birth.type !== "date") {
    await conn.query(
      "UPDATE users SET birthDate = NULL WHERE birthDate IS NOT NULL AND birthDate NOT REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}'"
    );
    await conn.query("UPDATE users SET birthDate = LEFT(birthDate, 10) WHERE birthDate IS NOT NULL");
    await conn.query("ALTER TABLE users MODIFY birthDate DATE NULL");
    log("  ~ users.birthDate convertido a DATE");
  }

  for (const [index, column] of [
    ["uq_users_userName", "userName"],
    ["uq_users_email", "email"],
  ]) {
    if (await indexExists(conn, "users", index)) continue;
    try {
      await conn.query(`ALTER TABLE users ADD UNIQUE KEY ${index} (${column})`);
      log(`  + índice único ${index}`);
    } catch (err) {
      log(`  ! No se pudo crear el índice único ${index} (¿valores duplicados en ${column}?): ${err.message}`);
    }
  }
};

const migrateProfessional = async (conn, log) => {
  if (!(await tableExists(conn, "professional"))) return;
  log("Migrando tabla professional...");
  for (const [col, ddl] of [
    ["profession", "VARCHAR(60) NULL"],
    ["experience", "INT NULL"],
    ["languages", "JSON NULL"],
    ["softSkills", "JSON NULL"],
    ["professionalLicense", "VARCHAR(60) NULL"],
    ["profileImage", "VARCHAR(255) NULL"],
    ["verificationStatus", "ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending'"],
    ["verifiedAt", "DATETIME NULL"],
    ["verifiedBy", "INT NULL"],
    ["rejectionReason", "VARCHAR(500) NULL"],
  ]) {
    await addColumn(conn, "professional", col, ddl, log);
  }
};

const pad = (n) => String(n).padStart(2, "0");

const migrateAppointments = async (conn, log) => {
  if (!(await tableExists(conn, "appointments"))) return;
  log("Migrando citas de appointments a availability + session...");
  const [rows] = await conn.query(`
    SELECT a.idAppointment, a.idClient, a.date, a.time, a.status, p.idProfessional
    FROM appointments a
    INNER JOIN professional p ON p.idUser = a.idProfessional
  `);

  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  let migrated = 0;

  for (const row of rows) {
    const date = String(row.date).slice(0, 10);
    const start = String(row.time).slice(0, 5);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(start)) continue;
    const [h, m] = start.split(":").map(Number);
    const end = `${pad(Math.min(h + 1, 23))}:${h + 1 > 23 ? "59" : pad(m)}`;
    const status = date < today ? "completed" : "booked";

    await conn.query(
      "INSERT IGNORE INTO availability (idProfessional, date, startTime, endTime, status) VALUES (?, ?, ?, ?, 'booked')",
      [row.idProfessional, date, start, end]
    );
    const [[slot]] = await conn.query(
      "SELECT idAvailability FROM availability WHERE idProfessional = ? AND date = ? AND startTime = ?",
      [row.idProfessional, date, start]
    );
    await conn.query("UPDATE availability SET status = 'booked' WHERE idAvailability = ?", [slot.idAvailability]);
    const [result] = await conn.query(
      "INSERT IGNORE INTO `session` (idUser, idProfessional, idAvailability, service, status) VALUES (?, ?, ?, 'Cita migrada', ?)",
      [row.idClient, row.idProfessional, slot.idAvailability, status]
    );
    if (result.insertId) {
      await conn.query(
        "INSERT INTO activity_log (idSession, idProfessional, actorUserId, action, detail) VALUES (?, ?, ?, 'booked', ?)",
        [result.insertId, row.idProfessional, row.idClient, JSON.stringify({ migratedFrom: "appointments", idAppointment: row.idAppointment, date, startTime: start })]
      );
      migrated += 1;
    }
  }

  await conn.query("RENAME TABLE appointments TO appointments_legacy_backup");
  log(`  ${migrated} cita(s) migradas. La tabla original se conservó como appointments_legacy_backup.`);
};

/**
 * beforeSchema=true: fix users/professional so schema.sql can create the new tables with FKs.
 * beforeSchema=false: move data that needs the new tables.
 */
const migrateLegacy = async (conn, { log = console.log, beforeSchema }) => {
  if (beforeSchema) {
    await migrateUsers(conn, log);
    await migrateProfessional(conn, log);
  } else {
    await migrateAppointments(conn, log);
  }
};

module.exports = { migrateLegacy };
