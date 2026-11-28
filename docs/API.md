# API reference

Base URL: `http://localhost:3000/api` with Docker Compose (through nginx; the API is also published on
`http://localhost:8088/api`) or `http://localhost:8080/api` when the API runs with `npm run dev`. Bodies are JSON unless noted. Authenticated endpoints need
`Authorization: Bearer <token>` (obtained from `POST /auth/login` or `POST /auth/register`).

Every error has the shape `{ "error": "<message in Spanish>" }` with a meaningful status code:
`400` validation, `401` missing/invalid token or wrong credentials, `403` wrong role or not the owner,
`404` not found, `409` conflict (duplicate user, slot already taken…), `429` rate limit.

A ready-to-import Postman collection and environment are in [`docs/postman/`](postman/). The collection runs end to end
(`npx newman run docs/postman/Boost.postman_collection.json -e docs/postman/Boost.postman_environment.json`): one token per
role, ids captured automatically and assertions on every response.

## Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | — | API and database status |

## Authentication (RF1)

| Method | Path | Auth | Body | Description |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | — | `userName` (document, 5–20 chars), `fullName`, `email`, `password` (8–72), `role` (`client`\|`professional`) | Creates the account and returns `{ token, user }` (step 1 of registration). |
| POST | `/auth/login` | — | `userName`, `password` | Returns `{ message, token, user }`. Limited to 10 attempts / 15 min. |
| POST | `/auth/forgot-password` | — | `email` | Always answers the same generic message. Sends a link valid for 60 minutes. Limited to 5 / 15 min. |
| POST | `/auth/reset-password` | — | `token`, `password` | Sets a new password and invalidates the token. |

## Users and profiles

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/users/me` | any | Own profile (includes verification data for professionals). |
| GET | `/users/:idUser` | owner or admin | Full profile of a user (own profile, or any profile for admins). |
| POST | `/register/client` | client | Step 2 / edit profile. `multipart/form-data`: `phoneNumber`, `city`, `address`, `birthDate`, `occupation`, `bio`, optional `profileImage` (JPG/PNG/WebP, 5 MB). |
| POST | `/register/professional` | professional | Step 2 / edit profile. Same contact fields plus `bio`, `profession`, `experience`, `professionalLicense`, `languages`, `softSkills` (arrays, sent as JSON strings in multipart). Changing the profession or license sends the credential back to `pending`. |
| GET | `/professionals?verified=true&profession=&q=` | — | Public directory (verified + pending; `verified=true` for verified only). |
| GET | `/professionals/:id` | optional | Public profile by the professional's **user id**. |

## Availability and sessions (RF2)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/availability/days?professional=<userId>` | optional | Days with slots and how many are free. |
| GET | `/availability?professional=<userId>&date=YYYY-MM-DD` | optional | Slots of a day. Public: free future slots of verified professionals. Owner: every slot plus who booked it. |
| POST | `/availability` | professional (verified) | `date`, `startTime`, `endTime`, `slotMinutes` (30/45/60/90). Splits the range into slots (max 16); rejects overlaps and past dates. Returns `{ message, slots }` with the `id` and `status` of each new slot. |
| PATCH | `/availability/:id` | professional (owner) | `status`: `available` \| `blocked`. |
| DELETE | `/availability/:id` | professional (owner) | Deletes a free slot; a slot with history is blocked instead. |
| POST | `/sessions` | client | `idAvailability`, optional `service`. Transactional; `409` if the slot was just taken. |
| GET | `/sessions/me?status=` | client, professional | Own sessions, each with `canModify` / `canComplete`. |
| POST | `/sessions/:id/reschedule` | client, professional (participant) | `idAvailability` of a free future slot of the same professional. |
| POST | `/sessions/:id/cancel` | client, professional (participant) | Frees the slot; the session is kept as `cancelled` with `cancelledBy`. |
| POST | `/sessions/:id/complete` | professional (owner) | Only after the start time. |

## Activity log

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/activity-log?action=&limit=&offset=` | professional, admin | Who booked, rescheduled, cancelled or completed sessions and when, plus credential decisions. Professionals only see their own entries; admins can filter with `professional=<id>`. |

## Credential verification (admin)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/admin/professionals?status=pending\|verified\|rejected` | admin | Professionals to review. |
| POST | `/admin/professionals/:idProfessional/verify` | admin | Marks the credential as verified. |
| POST | `/admin/professionals/:idProfessional/reject` | admin | `reason` (10–500 chars). |

## Activities (follow-up tasks)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/activities/me?status=pending\|done` | client, professional | Own activities (assigned to me / assigned by me). |
| GET | `/activities/clients` | professional | Clients who have had a session with me (the only ones I can assign to). |
| POST | `/activities` | professional | `idUser`, `title`, optional `description`, `dueDate`, `idSession`. |
| PATCH | `/activities/:id` | professional (owner) | `title`, `description`, `dueDate`. |
| PATCH | `/activities/:id/status` | client or professional (participant) | `status`: `pending` \| `done`. |
| DELETE | `/activities/:id` | professional (owner) | |

## Marketplace and simulated payments

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/resources?category=&q=&professional=<userId>` | — | Catalog (verified professionals only). No `url` in the list. |
| GET | `/resources/:id` | optional | Detail; `url` only for owner, admins and buyers. Includes `acquired`, `isOwner`. |
| GET | `/resources/mine` | professional | My resources (with `url`). |
| GET | `/resources/acquired` | client | My library (with `url`). |
| POST | `/resources` | professional (verified) | `title`, `description`, `url` (http/https), `category`, `price` (COP, 0 = free). |
| PUT | `/resources/:id` | professional (owner) | Same body as create. |
| DELETE | `/resources/:id` | professional (owner) | Deletes a resource; `409` if any client already obtained it (it can still be edited). |
| POST | `/resources/:id/acquire` | client | Free resources only. |
| POST | `/payments/checkout` | client | `idResource`. **Demo mode**: no card data is requested or stored; returns an approved payment with `mode: "demo"`. |
| GET | `/payments/me` | client | My simulated payments. |

## Contact

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/contact` | optional | `name`, `email`, optional `subject`, `message` (10–2000), optional `professional` (user id). Limited to 10 / hour. |
| GET | `/messages` | professional, admin | Inbox (professional: messages to me; admin: messages to the team). |
| PATCH | `/messages/:id/read` | professional, admin | Marks a message as read. |
