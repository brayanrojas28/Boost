# Deployment

## Option A — Docker Compose (recommended)

Requirements: Docker Desktop (or Docker Engine + Compose v2).

```bash
cp .env.example .env        # edit DB_PASSWORD, DB_ROOT_PASSWORD and JWT_SECRET
docker compose up --build
```

| Service | URL |
| --- | --- |
| Web (nginx + React build) | http://localhost:3000 |
| API | http://localhost:8088/api/health |
| Mail inbox (Mailpit) | http://localhost:8025 |
| MySQL | `localhost:3310` (user from `.env`) |

Host ports can be changed in `.env` with `WEB_PUBLIC_PORT`, `API_PUBLIC_PORT`, `DB_PUBLIC_PORT` and `MAIL_UI_PUBLIC_PORT`
(update `APP_URL` to the web port). `TZ` (default `America/Bogota`) sets the clock of the API and MySQL, which is used to reject
bookings and slots in the past.

On the **first** start MySQL runs `backend/database/schema.sql` and `seed.sql` (demo data). They only run when
the `db_data` volume is empty; to start from scratch run `docker compose down -v`.

Uploaded profile images are kept in the `uploads` volume.

E-mails (password recovery) are delivered to **Mailpit**, a local SMTP server with a web inbox, so the whole flow works
without an external mail provider. To send real e-mails set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASSWORD`
in `.env` (for example `SMTP_PORT=587`).

## Option B — Manual

Requirements: Node.js 20+ (22 recommended), MySQL 8.0+.

```bash
# 1. Database
cd backend
cp .env.example .env          # fill DB_*, JWT_SECRET, CORS_ORIGIN, APP_URL
npm install
npm run db:init -- --seed     # creates boostSoft, tables and demo data

# 2. API
npm run dev                   # or: npm start

# 3. Web (another terminal)
cd ../frontend
cp .env.example .env          # REACT_APP_API_URL=http://localhost:8080
npm install
npm start
```

To upgrade a database created with the original prototype (it had an `appointments` table), back it up and run
`npm run db:migrate`.

## Environment variables (backend)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | no | `8080` | API port |
| `NODE_ENV` | no | `development` | `production` enables strict checks |
| `DB_HOST`, `DB_PORT` | no | `127.0.0.1`, `3306` | MySQL server |
| `DB_USER`, `DB_PASSWORD` | **yes** | — | MySQL credentials |
| `DB_NAME` | no | `boostSoft` | Database name |
| `JWT_SECRET` | **yes in production** | random (dev only) | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | no | `2h` | Token lifetime |
| `CORS_ORIGIN` | no | `http://localhost:3000` | Comma-separated allowed origins |
| `APP_URL` | no | `http://localhost:3000` | Public web URL used in reset-password e-mails |
| `UPLOAD_DIR` | no | `backend/uploads` | Where profile images are stored |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | no | — (Docker: `mailpit`, `1025`) | Outgoing mail. Docker Compose uses the bundled Mailpit by default. Without `SMTP_HOST`, development prints the e-mail (with the reset link) in the console; production only logs a warning. |

Frontend: `REACT_APP_API_URL` (empty = same origin, which is what the nginx image uses).

## Production checklist

- Use a strong `JWT_SECRET` and database passwords; never commit `.env` files.
- Serve the site over HTTPS (put a reverse proxy such as Caddy, Traefik or a cloud load balancer in front of the `frontend` container).
- Set `APP_URL` / `CORS_ORIGIN` to the public domain.
- Point `SMTP_*` to a real mail provider (Mailpit only keeps e-mails in a local inbox).
- Do **not** load `seed.sql` in production (it contains demo accounts with a known password).
- Back up the MySQL volume and the `uploads` volume.
- Payments are simulated (`mode = demo`). Integrating a real payment gateway is out of scope; see [DECISIONS.md](DECISIONS.md).
