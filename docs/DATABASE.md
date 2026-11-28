# Database

MySQL 8.0+ database `boostSoft`, `utf8mb4`. Scripts live in `backend/database/`:

| File | Purpose |
| --- | --- |
| `schema.sql` | Creates the database and every table. Idempotent (`CREATE … IF NOT EXISTS`). |
| `seed.sql` | **Fictitious** demo data (password `Demo1234` for every account). Idempotent. |
| `../scripts/migrate-legacy.js` | Used by `npm run db:migrate` to upgrade a legacy `boostSoft` database (old `appointments` table, missing columns). |

Load them with `cd backend && npm run db:init -- --seed`, or manually:

```bash
mysql -u root -p < backend/database/schema.sql
mysql -u root -p boostSoft < backend/database/seed.sql
```

## Entity-relationship diagram

```mermaid
erDiagram
  users ||--o| professional : "has profile"
  users ||--o{ session : "books (client)"
  professional ||--o{ availability : publishes
  professional ||--o{ session : attends
  availability ||--o{ session : "is used by"
  session ||--o{ activity_log : "is audited in"
  professional ||--o{ activity_log : owns
  users ||--o{ activity_log : "acts in"
  professional ||--o{ activity : assigns
  users ||--o{ activity : "receives (client)"
  session |o--o{ activity : "follows up"
  professional ||--o{ digitalresource : publishes
  users ||--o{ payment : makes
  digitalresource |o--o{ payment : "is paid by"
  users ||--o{ resource_acquisition : owns
  digitalresource ||--o{ resource_acquisition : "is acquired in"
  payment |o--o| resource_acquisition : funds
  professional |o--o{ contact_message : receives
  users |o--o{ contact_message : sends
```

## Tables

| Table | Description | Key rules |
| --- | --- | --- |
| `users` | Every account (`client`, `professional`, `admin`). `userName` is the identity document used to log in. | `userName` and `email` unique; `password` is a bcrypt hash; `resetToken` stores only the SHA-256 hash of the reset token, with `resetTokenExp`. |
| `professional` | Professional profile (profession, experience, languages, soft skills, license) and credential verification. | One per user; `verificationStatus` = `pending` / `verified` / `rejected`, plus `verifiedAt`, `verifiedBy`, `rejectionReason`. |
| `availability` | Time slots published by a professional. | `status` = `available` / `booked` / `blocked`; UNIQUE (`idProfessional`, `date`, `startTime`); `endTime > startTime`. |
| `session` | A booked appointment between a client and a professional. | `status` = `booked` / `completed` / `cancelled`, `cancelledBy`. Generated column `activeAvailability` + UNIQUE index ⇒ at most one active session per slot. Sessions are never deleted. |
| `activity_log` | Audit trail: who booked, rescheduled, cancelled or completed a session, and credential decisions. | `action` + JSON `detail`; `actorUserId`. |
| `activity` | Follow-up tasks a professional assigns to a client. | `status` = `pending` / `done`, `completedAt`. Only for clients who have had a session with the professional. |
| `digitalresource` | Marketplace resources (guides, templates…). | `price >= 0` (0 = free); `url` is only returned to the owner, admins and buyers. |
| `payment` | **Simulated** payments. | `mode` is always `demo`; unique `reference`; no card data is stored anywhere. |
| `resource_acquisition` | Resources a client obtained (free or paid). | UNIQUE (`idUser`, `idResource`). |
| `contact_message` | Messages from the contact form or from a professional's public profile. | `idProfessional` NULL ⇒ message for the BOOST team; `status` = `new` / `read`. |

## Demo data (`seed.sql`)

All accounts are fictitious and use the password **`Demo1234`**. Log in with the document number.

| Document | Name | Role | Notes |
| --- | --- | --- | --- |
| 1000000001 | Administrador Demo | admin | Verifies credentials, reads team messages |
| 1000000002 | Laura Ejemplo Gómez | professional | Psychology · **verified** · has slots, sessions, resources |
| 1000000003 | Andrés Ejemplo Ruiz | professional | Finance · **verified** |
| 1000000004 | Marta Ejemplo Díaz | professional | Coach · **pending** verification |
| 1000000005 | Camila Cliente Demo | client | Has an upcoming and a past session |
| 1000000006 | Julián Cliente Demo | client | — |

Availability is generated relative to `CURDATE()` (next 5 days), so the demo always has future slots right after seeding.
