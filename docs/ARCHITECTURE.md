# Architecture

BOOST is a classic three-tier web application:

```mermaid
flowchart LR
  Browser["React SPA<br/>(frontend/)"] -- "HTTPS · JSON · JWT Bearer" --> API["Express API<br/>(backend/)"]
  API -- "mysql2 pool" --> DB[("MySQL 8<br/>boostSoft")]
  API -- "SMTP" --> Mail["Mail server<br/>(Mailpit in Docker)"]
  API -- "multer" --> Uploads[["uploads/ (profile images)"]]
```

In Docker the SPA is served by nginx, which also proxies `/api` and `/uploads` to the API, so the browser only talks to one origin.

## Backend (`backend/`)

Layered structure — each layer only calls the one below it:

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Routes | `src/routes` | URL + HTTP verb, middlewares (auth, role, validation, rate limit, upload) |
| Controllers | `src/controllers` | Read `req.valid` / `req.user`, call a service, send the response |
| Services | `src/services` | Business rules, transactions, authorization by ownership, activity log |
| Repositories | `src/repositories` | SQL only, with explicit column lists (parameterized queries) |
| Validators | `src/validators` | zod schemas; every message is in Spanish |
| Utils | `src/utils` | `AppError` helpers, serializers/mappers (safe response objects), dates, transactions |

Cross-cutting concerns:

- **Errors** — services throw `AppError` (`badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict`). The central `errorHandler` always answers `{ "error": "<Spanish message>" }` and never leaks stack traces. Express 5 forwards rejected promises automatically.
- **Authentication** — `POST /api/auth/login` returns a JWT (`{ idUser, role }`, default lifetime 2 h). `auth` middleware reads `Authorization: Bearer <token>` and sets `req.user`; `optionalAuth` does the same without failing; `requireRole(...)` checks the role.
- **Security** — helmet headers, CORS allow-list (`CORS_ORIGIN`), JSON body limit, rate limits on login/register/password reset/contact, bcrypt password hashes, password reset tokens stored only as SHA-256 hashes, upload filter (JPG/PNG/WebP only, 5 MB), no sensitive column ever reaches a response (`utils/serializers.js`, `utils/mappers.js`, checked by `tests/security.test.js`).
- **Consistency** — booking and rescheduling run inside a transaction with `SELECT … FOR UPDATE` row locks, and the `session.activeAvailability` generated column has a UNIQUE index, so a slot can never hold two active sessions even under concurrency.
- **Audit trail** — every booking, reschedule, cancellation, completion and credential decision is written to `activity_log` with the actor and a JSON detail.

## Frontend (`frontend/`)

| Folder | Content |
| --- | --- |
| `src/services/api.js` | Single `fetch` client: base URL from `REACT_APP_API_URL`, Bearer token, Spanish network errors, global 401 handler |
| `src/services/*.service.js` | One module per backend area (auth, scheduling, activities, marketplace, admin, contact, professionals) |
| `src/context/AuthContext.jsx` | Session state (token + user in `localStorage`), refreshes `/users/me` on load, logs out on 401 |
| `src/components/routing/ProtectedRoute.jsx` | Guards route groups by role |
| `src/components/feedback` | Toasts and confirmation dialogs (no `alert`/`confirm`) |
| `src/components/ui`, `styles/` | Small UI kit: cards, badges, modal, loading/empty/error states |
| `src/pages/*.module` | One folder per screen |

### Routes

| Path | Access |
| --- | --- |
| `/`, `/servicios`, `/especialidades`, `/contacto`, `/recover`, `/reset-password`, `/login`, `/register…` | Public |
| `/professionals`, `/professional/public/:id`, `/recursos`, `/recursos/:id` | Public (dashboard shell when signed in) |
| `/client/dashboard`, `/client/profile`, `/client/biblioteca` | Client |
| `/professional/dashboard`, `/professional/profile`, `/professional/disponibilidad`, `/professional/historial`, `/professional/recursos` | Professional |
| `/citas`, `/actividades` | Client and professional |
| `/mensajes` | Professional and admin |
| `/admin/profesionales` | Admin |

## Testing

- `backend/tests` — Jest + Supertest against the real Express app with repositories mocked (no database needed): auth, scheduling rules, roles, admin verification, activities, marketplace, security (no secrets in responses), validators.
- `frontend/src/__tests__` — Jest + React Testing Library: login, protected routes, booking flow, 404.
