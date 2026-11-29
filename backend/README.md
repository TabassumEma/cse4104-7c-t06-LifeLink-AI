# Backend – Node.js + Express.js REST API (`/api/v1`)

- `src/routes/` – auth, users, donors, hospitals, requests, responses, donations, notifications, ai, admin, public
- `src/controllers/` – request handling for each route
- `src/services/` – matching, AI (Gemini), request completion, cooldown, notification, admin/stats
- `src/models/` – MySQL queries (mysql2)
- `src/middleware/` – JWT auth, role guard, validation, rate limiting
- `src/jobs/` – node-cron daily job (cooldown reminders, expire old requests)
- `src/config/` – database and environment config

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

Run: `npm install` then `npm run dev` → health check at http://localhost:5000/api/v1/health
