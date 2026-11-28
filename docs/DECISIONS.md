# Design decisions

Short record of the choices made while finishing the MVP, and why.

1. **Booking only with verified professionals.** The original document requires professionals' credentials to be validated. A professional starts as `pending`; only an administrator can verify or reject the credential (with a reason). Until then they cannot publish availability or resources and nobody can book with them. Changing the profession or license sends the credential back to review.

2. **"Activity manager" = follow-up tasks + audit log.** The documentation mentions an activity manager without detailing it. It was implemented in two parts:
   - *Activities*: tasks a professional assigns to a client (title, description, due date, pending/done), only for clients who have had a session with that professional.
   - *Activity log*: an immutable record of who booked, rescheduled, cancelled or completed a session and when (RF2), plus credential decisions.

3. **Slots instead of free-form appointments.** Professionals publish time ranges that are split into fixed slots (30/45/60/90 min). Clients pick a free slot. This makes double booking easy to prevent and gives the professional control of their agenda.

4. **No double booking, enforced in the database.** Booking/rescheduling use transactions with row locks, and a generated column (`activeAvailability`) with a UNIQUE index guarantees one active session per slot even with concurrent requests.

5. **Sessions are never deleted.** Cancelling keeps the row (`cancelled`, `cancelledBy`) so the history and the log stay consistent. A slot with history is blocked instead of deleted.

6. **Simulated payments.** The marketplace needs a checkout, but handling real money and card data requires a payment gateway, PCI compliance and legal agreements that are outside an academic MVP. The checkout is clearly labelled *"Modo demostración"*, asks for no card data, stores nothing sensitive and records payments with `mode = 'demo'`. Replacing `payment.service.js` with a real gateway (e.g. Wompi, Mercado Pago, Stripe) is the natural next step.

7. **Resource links are private.** The catalog never exposes a resource's URL; only the owner, admins and clients who acquired it receive it.

8. **Document number as login.** Kept from the original prototype (`userName` = identity document) because it is what the team designed; e-mail is still unique and used for password recovery.

9. **Password recovery without storing tokens.** A random 32-byte token is sent by e-mail; only its SHA-256 hash and an expiry (60 minutes) are stored. The endpoint always gives the same answer to avoid revealing which e-mails exist.

10. **Spanish product, English engineering docs.** All UI text and API error messages are in Spanish (the target users are in Colombia); README and technical documentation are in English for the portfolio.

11. **Honest marketing copy.** Unverifiable claims from the prototype (user counts, ratings, "24/7", "certified experts") were replaced by descriptions of what the platform actually does.

12. **Bundled mail inbox.** Docker Compose includes Mailpit (a local SMTP server with a web inbox), so password recovery works end to end without an external provider. Production only needs `SMTP_*` pointing to a real provider.

13. **Obtained resources are kept.** A resource that at least one client obtained (free or paid) cannot be deleted (`409`); the professional can still edit it. Deleting it would remove the client's access to something they acquired or paid for.

14. **Docker host ports.** Defaults are 3000 (web), 8088 (API), 3310 (MySQL) and 8025 (mail inbox) because 8080 and 3307 are frequently used by other local services; all of them can be changed in `.env`.

## Out of scope / roadmap

- Real payment gateway and paid sessions.
- Video calls inside the platform (sessions are booked here and held by the professional's own channel).
- Ratings and reviews.
- E-mail/SMS reminders for upcoming sessions.
- Document upload for credential verification (today the admin checks the license number).
- Admin user management and metrics dashboard.
