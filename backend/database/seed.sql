-- =====================================================================
-- BOOST - Demo data (FICTITIOUS). Do not use in production.
-- All demo accounts use the password:  Demo1234
-- Run after schema.sql:
--   mysql -u root -p boostSoft < backend/database/seed.sql
--   (or: cd backend && npm run db:init -- --seed)
-- The script is idempotent: running it again does not duplicate data.
-- =====================================================================

-- Interpret this file as UTF-8 (accents and ñ) whatever the default charset of the mysql client is.
SET NAMES utf8mb4;

-- bcrypt hash of "Demo1234"
SET @demo_hash = '$2b$10$KMrMpYa/mHxlp1G8hrhNWuTpc8YiKsABjNtxqHVCOiTtAmBv1nKP6';

-- ---------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------
INSERT IGNORE INTO users (userName, fullName, email, password, role, phoneNumber, city, address, birthDate, occupation, bio) VALUES
('1000000001', 'Administrador Demo', 'admin.demo@example.com', @demo_hash, 'admin', '3000000001', 'Medellín', NULL, '1990-01-15', 'Administración de la plataforma', 'Cuenta de administración de demostración.'),
('1000000002', 'Laura Ejemplo Gómez', 'laura.demo@example.com', @demo_hash, 'professional', '3000000002', 'Medellín', NULL, '1988-04-20', NULL, 'Perfil de demostración. Psicóloga ficticia enfocada en manejo del estrés y hábitos de autocuidado.'),
('1000000003', 'Andrés Ejemplo Ruiz', 'andres.demo@example.com', @demo_hash, 'professional', '3000000003', 'Bogotá', NULL, '1985-09-02', NULL, 'Perfil de demostración. Asesor financiero ficticio que acompaña la organización del presupuesto personal.'),
('1000000004', 'Marta Ejemplo Díaz', 'marta.demo@example.com', @demo_hash, 'professional', '3000000004', 'Cali', NULL, '1992-12-10', NULL, 'Perfil de demostración. Coach de vida ficticia; su credencial aún está pendiente de verificación.'),
('1000000005', 'Camila Cliente Demo', 'camila.demo@example.com', @demo_hash, 'client', '3000000005', 'Medellín', NULL, '1998-06-30', 'Estudiante', 'Cuenta de cliente de demostración.'),
('1000000006', 'Julián Cliente Demo', 'julian.demo@example.com', @demo_hash, 'client', '3000000006', 'Bogotá', NULL, '1995-03-18', 'Diseñador', 'Cuenta de cliente de demostración.');

SET @admin  = (SELECT idUser FROM users WHERE userName = '1000000001');
SET @uLaura = (SELECT idUser FROM users WHERE userName = '1000000002');
SET @uAndres = (SELECT idUser FROM users WHERE userName = '1000000003');
SET @uMarta = (SELECT idUser FROM users WHERE userName = '1000000004');
SET @camila = (SELECT idUser FROM users WHERE userName = '1000000005');
SET @julian = (SELECT idUser FROM users WHERE userName = '1000000006');

-- ---------------------------------------------------------------------
-- Professional profiles (2 verified, 1 pending)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO professional (idUser, profession, experience, languages, softSkills, professionalLicense, verificationStatus, verifiedAt, verifiedBy) VALUES
(@uLaura, 'psicología', 8, JSON_ARRAY('Español', 'Inglés'), JSON_ARRAY('Empatía', 'Comunicación', 'Paciencia'), 'DEMO-PSI-0001', 'verified', NOW(), @admin),
(@uAndres, 'finanzas', 10, JSON_ARRAY('Español'), JSON_ARRAY('Comunicación', 'Liderazgo'), 'DEMO-FIN-0002', 'verified', NOW(), @admin),
(@uMarta, 'coach', 4, JSON_ARRAY('Español', 'Portugués'), JSON_ARRAY('Creatividad', 'Flexibilidad'), 'DEMO-COA-0003', 'pending', NULL, NULL);

SET @pLaura  = (SELECT idProfessional FROM professional WHERE idUser = @uLaura);
SET @pAndres = (SELECT idProfessional FROM professional WHERE idUser = @uAndres);

-- ---------------------------------------------------------------------
-- Availability: next 5 days, five 1-hour slots per day for verified professionals
-- ---------------------------------------------------------------------
INSERT IGNORE INTO availability (idProfessional, date, startTime, endTime, status)
SELECT p.idProfessional, DATE_ADD(CURDATE(), INTERVAL d.n DAY), h.t, ADDTIME(h.t, '01:00:00'), 'available'
FROM professional p
CROSS JOIN (SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) d
CROSS JOIN (SELECT CAST('09:00:00' AS TIME) AS t UNION ALL SELECT CAST('10:00:00' AS TIME) UNION ALL SELECT CAST('11:00:00' AS TIME)
            UNION ALL SELECT CAST('14:00:00' AS TIME) UNION ALL SELECT CAST('15:00:00' AS TIME)) h
WHERE p.idProfessional IN (@pLaura, @pAndres);

-- A past slot (for the history of completed sessions)
INSERT IGNORE INTO availability (idProfessional, date, startTime, endTime, status)
VALUES (@pLaura, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '10:00:00', '11:00:00', 'booked');

-- ---------------------------------------------------------------------
-- Sessions: one upcoming (booked) and one past (completed) for Camila with Laura
-- ---------------------------------------------------------------------
SET @slotNext = (SELECT idAvailability FROM availability
                 WHERE idProfessional = @pLaura AND date = DATE_ADD(CURDATE(), INTERVAL 1 DAY) AND startTime = '10:00:00');
SET @slotPast = (SELECT idAvailability FROM availability
                 WHERE idProfessional = @pLaura AND date = DATE_SUB(CURDATE(), INTERVAL 3 DAY) AND startTime = '10:00:00');

INSERT INTO `session` (idUser, idProfessional, idAvailability, service, status)
SELECT @camila, @pLaura, @slotNext, 'Manejo del estrés', 'booked' FROM DUAL
WHERE @slotNext IS NOT NULL AND NOT EXISTS (SELECT 1 FROM `session` WHERE idAvailability = @slotNext);
UPDATE availability SET status = 'booked' WHERE idAvailability = @slotNext;

INSERT INTO `session` (idUser, idProfessional, idAvailability, service, status)
SELECT @camila, @pLaura, @slotPast, 'Primera sesión de orientación', 'completed' FROM DUAL
WHERE @slotPast IS NOT NULL AND NOT EXISTS (SELECT 1 FROM `session` WHERE idAvailability = @slotPast);

SET @sessNext = (SELECT idSession FROM `session` WHERE idAvailability = @slotNext AND status = 'booked' LIMIT 1);
SET @sessPast = (SELECT idSession FROM `session` WHERE idAvailability = @slotPast LIMIT 1);

-- Activity log for the demo sessions
INSERT INTO activity_log (idSession, idProfessional, actorUserId, action, detail)
SELECT @sessNext, @pLaura, @camila, 'booked',
       JSON_OBJECT('service', 'Manejo del estrés', 'date', DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '%Y-%m-%d'), 'startTime', '10:00')
FROM DUAL WHERE @sessNext IS NOT NULL AND NOT EXISTS (SELECT 1 FROM activity_log WHERE idSession = @sessNext);

INSERT INTO activity_log (idSession, idProfessional, actorUserId, action, detail)
SELECT @sessPast, @pLaura, @uLaura, 'completed', JSON_OBJECT('service', 'Primera sesión de orientación')
FROM DUAL WHERE @sessPast IS NOT NULL AND NOT EXISTS (SELECT 1 FROM activity_log WHERE idSession = @sessPast);

-- ---------------------------------------------------------------------
-- Activities assigned by Laura to Camila
-- ---------------------------------------------------------------------
INSERT INTO activity (idSession, idProfessional, idUser, title, description, dueDate, status)
SELECT @sessPast, @pLaura, @camila, 'Registro diario de emociones',
       'Anota cada noche tres situaciones del día y cómo te sentiste. Lo revisaremos en la próxima sesión.',
       DATE_ADD(CURDATE(), INTERVAL 4 DAY), 'pending'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM activity WHERE idUser = @camila AND title = 'Registro diario de emociones');

INSERT INTO activity (idSession, idProfessional, idUser, title, description, dueDate, status, completedAt)
SELECT @sessPast, @pLaura, @camila, 'Ejercicio de respiración 4-7-8',
       'Practica el ejercicio dos veces al día durante una semana.',
       DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'done', NOW()
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM activity WHERE idUser = @camila AND title = 'Ejercicio de respiración 4-7-8');

-- ---------------------------------------------------------------------
-- Marketplace resources (one free, one paid)
-- ---------------------------------------------------------------------
INSERT INTO digitalresource (idProfessional, title, description, url, category, price)
SELECT @pLaura, 'Guía de respiración consciente (demo)',
       'Recurso de demostración: guía breve con ejercicios de respiración para momentos de estrés.',
       'https://example.com/recursos/guia-respiracion', 'Salud mental', 0
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM digitalresource WHERE title = 'Guía de respiración consciente (demo)');

INSERT INTO digitalresource (idProfessional, title, description, url, category, price)
SELECT @pAndres, 'Plantilla de presupuesto mensual (demo)',
       'Recurso de demostración: hoja de cálculo para organizar ingresos, gastos y ahorro.',
       'https://example.com/recursos/plantilla-presupuesto', 'Finanzas', 15000
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM digitalresource WHERE title = 'Plantilla de presupuesto mensual (demo)');
