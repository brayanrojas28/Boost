# BOOST

**BOOST** is a web platform that connects people with professionals in psychology, finance, education, coaching and career guidance. Clients find a **verified** professional, book a session in a free time slot and receive follow-up activities and digital resources. Professionals manage their agenda, see who booked or cancelled and when, and publish resources in a small marketplace.

> The user interface and API messages are in **Spanish** (the product targets Colombia). The code and engineering docs are in English.

![CI](https://github.com/brayanrojas28/Boost/actions/workflows/ci.yml/badge.svg)

## Features

| Area | What it does |
| --- | --- |
| Accounts (RF1) | Two-step registration (account → profile with photo), login with document number + password (JWT), password recovery by e-mail, roles: client, professional, admin |
| Credential verification | Professionals start as *pending*; an admin verifies or rejects the credential (with a reason). Only verified professionals can be booked or publish resources |
| Scheduling (RF2) | Professionals publish availability split into 30/45/60/90-minute slots, block or delete them. Clients book, reschedule or cancel; professionals mark sessions as completed. Double booking is prevented at database level |
| Activity log | Every booking, reschedule, cancellation and completion is recorded: who did it, when, and the details |
| Activities | Professionals assign follow-up tasks to their clients; clients mark them as done |
| Marketplace | Free or paid digital resources; links are only revealed to buyers, and a resource that clients already obtained cannot be deleted. **Checkout is simulated (demo mode)** — no card data is requested or stored |
| Contact | Contact form for the team and private messages to a professional, with an inbox for professionals and admins |

## Tech stack

- **Frontend:** React 19, React Router 7, Create React App, React Testing Library
- **Backend:** Node.js, Express 5, mysql2, zod, JSON Web Tokens, bcrypt, helmet, express-rate-limit, multer, nodemailer
- **Database:** MySQL 8
- **Tooling:** Jest + Supertest, Postman + Newman, Docker Compose (MySQL + API + nginx + Mailpit), GitHub Actions

## Screenshots

Captured from the running app with the demo data (`seed.sql`). More in [`docs/screenshots/`](docs/screenshots/).

| | |
|---|---|
| ![Home page](docs/screenshots/01-home.png) <br> **Home** | ![Professionals gallery](docs/screenshots/02-professionals.png) <br> **Professionals (verified badge)** |
| ![Public profile with booking](docs/screenshots/03-public-profile-booking.png) <br> **Public profile and booking** | ![My sessions](docs/screenshots/04-my-sessions.png) <br> **My sessions (reschedule / cancel)** |
| ![Activities](docs/screenshots/05-activities.png) <br> **Activity manager** | ![Availability](docs/screenshots/06-availability.png) <br> **Professional availability** |
| ![Marketplace](docs/screenshots/07-marketplace.png) <br> **Digital resources marketplace** | ![Admin verification](docs/screenshots/08-admin-verification.png) <br> **Admin: credential verification** |
| ![Login](docs/screenshots/00-login.png) <br> **Login** | ![Mobile menu](docs/screenshots/09-mobile-menu.png) <br> **Dashboard menu at 360 px** |

## Project structure

```
Boost/
├── backend/            Express API (routes → controllers → services → repositories)
│   ├── database/       schema.sql, seed.sql (demo data)
│   ├── scripts/        db:init / db:migrate helpers
│   ├── src/
│   └── tests/          Jest + Supertest
├── frontend/           React SPA (pages/*.module, services, context, components)
├── docs/               Architecture, database, API, deployment, decisions, Postman collection
├── docker-compose.yml
└── .github/workflows/  CI
```

## Getting started

### Option A — Docker

```bash
git clone https://github.com/brayanrojas28/Boost.git
cd Boost
cp .env.example .env          # change the passwords and JWT_SECRET
docker compose up --build
```

The database is created and filled with demo data on the first start.

| Service | URL |
| --- | --- |
| Web app | http://localhost:3000 |
| API (also reachable through the web app at `/api`) | http://localhost:8088/api/health |
| Mail inbox (Mailpit) — password recovery e-mails arrive here | http://localhost:8025 |
| MySQL | `localhost:3310` (user and password from `.env`) |

If a port is already in use, change `WEB_PUBLIC_PORT`, `API_PUBLIC_PORT`, `DB_PUBLIC_PORT` or `MAIL_UI_PUBLIC_PORT` in `.env` (keep `APP_URL` on the web port) and run `docker compose up -d` again.
`docker compose down` stops the stack; `docker compose down -v` also deletes the data, so the demo data is loaded again on the next start.

### Option B — Local (Node.js 20+ and MySQL 8)

```bash
git clone https://github.com/brayanrojas28/Boost.git
cd Boost/backend
cp .env.example .env          # set DB_USER, DB_PASSWORD, JWT_SECRET…
npm install
npm run db:init -- --seed     # creates the boostSoft database, tables and demo data
npm run dev                   # API on http://localhost:8080 (reset e-mails are printed in this console)

# in a second terminal
cd Boost/frontend
cp .env.example .env          # REACT_APP_API_URL=http://localhost:8080
npm install
npm start                     # web on http://localhost:3000
```

If port 8080 is busy, set another `PORT` in `backend/.env` and use the same port in `REACT_APP_API_URL` (`frontend/.env`).

You can also load the SQL by hand: `mysql -u root -p < backend/database/schema.sql` and then
`mysql -u root -p boostSoft < backend/database/seed.sql`.

### Environment variables

| Variable | Where | Description |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | backend | MySQL connection (`DB_NAME` defaults to `boostSoft`) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | backend | Token signing secret (required in production) and lifetime |
| `CORS_ORIGIN`, `APP_URL` | backend | Allowed web origin(s) and public web URL for e-mail links |
| `SMTP_*` | backend | Mail server. Docker uses the bundled Mailpit inbox by default; without `SMTP_HOST` the local API prints reset e-mails in the console |
| `REACT_APP_API_URL` | frontend | API base URL (empty = same origin) |
| `TZ` | backend / Docker | Time zone used to reject bookings in the past (Docker default `America/Bogota`) |
| `DB_ROOT_PASSWORD`, `WEB_PUBLIC_PORT`, `API_PUBLIC_PORT`, `DB_PUBLIC_PORT`, `MAIL_UI_PUBLIC_PORT` | root `.env` (Docker) | MySQL root password and host ports (defaults 3000, 8088, 3310, 8025) |

Full list in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Demo accounts

Created by `seed.sql`. **All data is fictitious.** Password for every account: `Demo1234`. Log in with the document number.

| Document | Role | Description |
| --- | --- | --- |
| `1000000001` | Admin | Reviews credentials and team messages |
| `1000000002` | Professional | Laura (psychology) — verified, with slots, sessions and a free resource |
| `1000000003` | Professional | Andrés (finance) — verified, with a paid resource |
| `1000000004` | Professional | Marta (coaching) — credential pending |
| `1000000005` | Client | Camila — upcoming and past sessions, activities |
| `1000000006` | Client | Julián — new client |

Running the Postman collection changes the demo data (it books and cancels sessions, creates resources and reviews Marta's credential). Run `docker compose down -v && docker compose up -d` to start over.

## API overview

All endpoints live under `/api`; errors are `{ "error": "<Spanish message>" }`.

| Group | Main endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Profiles | `GET /users/me`, `POST /register/client`, `POST /register/professional`, `GET /professionals`, `GET /professionals/:id` |
| Scheduling | `GET/POST /availability`, `GET /availability/days`, `PATCH/DELETE /availability/:id`, `POST /sessions`, `GET /sessions/me`, `POST /sessions/:id/{reschedule,cancel,complete}` |
| Activity log | `GET /activity-log` |
| Admin | `GET /admin/professionals`, `POST /admin/professionals/:id/{verify,reject}` |
| Activities | `GET /activities/me`, `GET /activities/clients`, `POST /activities`, `PATCH /activities/:id`, `PATCH /activities/:id/status`, `DELETE /activities/:id` |
| Marketplace | `GET/POST /resources`, `GET/PUT/DELETE /resources/:id`, `GET /resources/{mine,acquired}`, `POST /resources/:id/acquire`, `POST /payments/checkout`, `GET /payments/me` |
| Contact | `POST /contact`, `GET /messages`, `PATCH /messages/:id/read` |

Details in [docs/API.md](docs/API.md) and the Postman collection in [docs/postman/](docs/postman/).

## Testing

```bash
cd backend && npm test                        # API tests (no database needed: repositories are mocked)
cd frontend && npm test -- --watchAll=false   # UI tests

# End-to-end API run against the Docker stack (59 requests, 151 assertions)
npx newman run docs/postman/Boost.postman_collection.json -e docs/postman/Boost.postman_environment.json
```

The Postman collection can also be imported in Postman and executed with the Collection Runner. It logs in with the demo accounts, keeps one token per role, stores the ids it creates and reads the password-recovery e-mail from Mailpit. The API rate limits (10 logins and 5 password-recovery requests per 15 minutes per IP) allow two full runs in a row.

GitHub Actions runs both suites and the production build on every push and pull request.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database and ER diagram](docs/DATABASE.md)
- [API reference](docs/API.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Design decisions and roadmap](docs/DECISIONS.md)

## Roadmap

- Real payment gateway and paid sessions
- Video calls and session reminders by e-mail
- Ratings and reviews
- Document upload for credential verification
- Admin metrics dashboard

## Authors

- **Brayan Stiven Rojas Fernández** — backend — [@brayanrojas28](https://github.com/brayanrojas28)
- **Daniel Castro Calderín** — frontend / UX

## License

No license has been chosen yet, so all rights are reserved by the authors. Add a `LICENSE` file before reusing the code.
