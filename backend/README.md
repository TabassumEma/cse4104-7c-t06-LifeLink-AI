# Backend – Node.js + Express.js REST API (`/api/v1`)

LifeLink AI backend: Express 5 REST API connected to a **Supabase PostgreSQL** database,
with JWT authentication, bcrypt password hashing, role-based access and request validation.

## Setup

```bash
cd backend
cp .env.example .env     # set DATABASE_URL (Supabase connection string) and JWT_SECRET
npm install
npm run db:setup         # creates the 11 tables in Supabase (database/schema.sql + seed.sql)
npm run db:seed          # demo users: admin, requester, 12 donors (password: Password123)
npm run dev              # http://localhost:5000/api/v1/health
npm run test:api         # runs the Postman collection with Newman (server must be running)
```

`DATABASE_URL` comes from Supabase → **Connect** → Connection string → URI. Use the
**Session pooler** string (works on IPv4 and IPv6). Never commit `.env`.

## Folder structure

| Folder | Purpose |
|---|---|
| `src/ai/` | Gemini client, prompt loader, output validation, parsing and ranking (prompts are in `../ai/prompts`) |
| `src/config/` | environment checks, PostgreSQL pool + transaction helper |
| `src/routes/` | route definitions, mounted under `/api/v1` |
| `src/validators/` | express-validator rules for every input |
| `src/middleware/` | `authenticate` (JWT), `authorize` (roles), `validate`, rate limiting, error handler |
| `src/controllers/` | HTTP request handlers |
| `src/services/` | business logic: auth, rule-based donor matching, "I'm Going" transaction |
| `src/models/` | SQL queries (parameterised, no string concatenation of user input) |
| `src/utils/` | `ApiError`, response helpers, blood compatibility / cooldown / distance |
| `src/jobs/` | node-cron jobs (Week 09) |
| `scripts/` | `setupDb.js`, `seed.js` |

## Response format

```json
{ "success": true, "message": "optional", "data": { } }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [{ "field": "email", "message": "..." }] } }
```

Status codes: 200/201 success · 400 bad input / invalid JSON · 401 not logged in / bad token ·
403 wrong role · 404 not found · 409 duplicate / conflict · 422 validation · 429 rate limit · 500/503 server / database.

## Endpoints (42)

🔒 = needs `Authorization: Bearer <token>` · role shown when restricted

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | public | API + database status |
| **Auth** | | | |
| POST | `/auth/register` | public | register donor or requester (donor profile created in same transaction) |
| POST | `/auth/login` | public | login, returns JWT |
| POST | `/auth/logout` | 🔒 | revokes all current tokens (token_version + 1) |
| GET | `/auth/me` | 🔒 | current user from token |
| POST | `/auth/forgot-password` | public | creates a 30-minute one-time reset token (hashed in DB) |
| POST | `/auth/reset-password` | public | sets new password with reset token |
| PUT | `/auth/change-password` | 🔒 | change password, returns new token |
| **Users** | | | |
| GET | `/users/profile` | 🔒 | my profile (+ donor profile for donors) |
| PUT | `/users/profile` | 🔒 | update name, phone, gender, date of birth, district, email notifications |
| **Donors** | | | |
| GET | `/donors/me` | 🔒 donor | donor profile with eligibility |
| PUT | `/donors/me` | 🔒 donor | blood group, location, last donation date (recalculates cooldown) |
| PATCH | `/donors/me/availability` | 🔒 donor | available / hidden |
| GET | `/donors/me/requests` | 🔒 donor | requests I was matched to |
| GET | `/donors/me/responses` | 🔒 donor | my "I'm Going" history |
| GET | `/donors/search` | 🔒 requester, admin | search by blood group / district (phone hidden) |
| **Hospitals** | | | |
| GET | `/hospitals` | public | list approved hospitals (`district`, `q`, `page`, `limit`) |
| GET | `/hospitals/:id` | public | hospital details |
| POST | `/hospitals` | 🔒 requester, admin | add hospital (pending until admin approves) |
| PATCH | `/hospitals/:id/approve` | 🔒 admin | approve hospital |
| **Blood requests** | | | |
| POST | `/requests` | 🔒 requester, admin | create request + donor matching (Gemini ranking, rules as fallback) + notifications |
| GET | `/requests` | 🔒 | active requests feed (`blood_group`, `urgency`, `district`, `status`) |
| GET | `/requests/mine` | 🔒 requester, admin | my requests |
| GET | `/requests/:id` | 🔒 | request details (contact phone only for owner / accepted donor) |
| PUT | `/requests/:id` | 🔒 owner | edit an open request |
| PATCH | `/requests/:id/cancel` | 🔒 owner | cancel and notify accepted donors |
| GET | `/requests/:id/matches` | 🔒 owner, admin | ranked matched donors with reasons |
| POST | `/requests/:id/match` | 🔒 owner, admin | re-run matching (AI rate limit) |
| **AI** | | | |
| POST | `/ai/parse-request` | 🔒 requester, admin | free text → form fields (10 calls per user per minute) |
| POST | `/requests/:id/respond` | 🔒 donor | "I'm Going" (locked transaction, auto-fulfil) |
| PATCH | `/requests/:id/respond/cancel` | 🔒 donor | cancel my response (request reopens) |
| GET | `/requests/:id/responses` | 🔒 owner, admin | donor responses (phone shown after acceptance) |
| **Notifications** | | | |
| GET | `/notifications` | 🔒 | my notifications (`unread_only`) |
| PATCH | `/notifications/:id/read` | 🔒 | mark one as read |
| PATCH | `/notifications/read-all` | 🔒 | mark all as read |
| **Admin** | | | |
| GET | `/admin/stats` | 🔒 admin | totals + blood group statistics |
| GET | `/admin/users` | 🔒 admin | list / filter users |
| PATCH | `/admin/users/:id/status` | 🔒 admin | verify / block / unblock (logged in admin_actions) |
| PATCH | `/admin/requests/:id/remove` | 🔒 admin | remove fake request (logged) |
| GET | `/admin/actions` | 🔒 admin | admin action log |
| GET | `/admin/ai-logs` | 🔒 admin | Gemini calls: totals and latest 50 |
| **Public** | | | |
| GET | `/public/stats` | public | landing page numbers |

## Testing

`postman/CSE4104-7C-T06_APICollection.json` – 55 requests / 168 assertions covering success
responses, validation errors, authentication failures and role checks. Import it into Postman and
use **Run collection**, or run `npm run test:api` (Newman) which also writes `postman/test-report.html`.

AI tests:

```bash
npm test                   # unit tests: validation, every AI failure type, privacy (no real AI calls)
npm run start:ai-off       # second API on port 5001 without a Gemini key
npm run test:ai            # Postman AI tests (needs both servers)
npm run ai:test -- rank    # compare prompt versions with real Gemini calls (see ../ai/README.md)
```
