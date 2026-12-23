# LifeLink AI – Frontend Engineering Guide (`frontend.md`)

This document is the complete technical specification for building the **LifeLink AI** React frontend in `frontend/` and connecting it to the existing Express REST API in `backend/`.

Read this together with [design.md](design.md) and the visual mockups in `design/ui-screens/`.

---

## 1. Existing Workspace & Tech Stack

The frontend scaffold already exists in `frontend/` with these exact installed dependencies (`frontend/package.json`):

* **Framework:** React `19.3.1` + Vite `8.4.0`
* **Styling:** Tailwind CSS `4.3.5` (`@tailwindcss/vite`, configured in `frontend/vite.config.js` and `frontend/src/index.css`)
* **Routing:** `react-router-dom` `7.18.7`
* **HTTP Client:** `axios` `1.21.1`
* **Icons:** `lucide-react` `1.83.0`
* **Charts:** `recharts` `3.11.2`
* **Environment:** `frontend/.env.example` sets `VITE_API_URL=http://localhost:5000/api/v1`

### Immediate Setup Check
1. Add the **Inter** Google Font `<link>` to `frontend/index.html` so typography matches `design.md`.
2. Ensure `frontend/.env` exists (copy from `frontend/.env.example`).
3. Run `npm install` and `npm run dev` inside `frontend/` (`http://localhost:5173`).

---

## 2. Recommended `frontend/src/` Folder Structure

```text
frontend/src/
├── main.jsx
├── App.jsx
├── index.css
├── context/
│   ├── AuthContext.jsx          # JWT storage, current user, login/register/logout/refresh
│   └── ToastContext.jsx         # Global toast notifications (success, error, warning)
├── services/
│   ├── api.js                   # Axios instance, Bearer token interceptor, 401 handler
│   ├── authService.js
│   ├── userService.js
│   ├── donorService.js
│   ├── hospitalService.js
│   ├── requestService.js
│   ├── notificationService.js
│   ├── adminService.js
│   ├── aiService.js             # AI endpoints with graceful fallback handling
│   └── publicService.js
├── utils/
│   ├── blood.js                 # BLOOD_GROUPS, cooldown helper, compatibility helper
│   ├── formatters.js            # Bangladesh UTC+6 date/time formatting, maskName()
│   └── validators.js            # BD phone regex, password rules, age 18–65 check
├── components/
│   ├── layout/
│   │   ├── AppShell.jsx         # Desktop sidebar + TopBar + MobileBottomNav
│   │   ├── Sidebar.jsx
│   │   ├── TopBar.jsx
│   │   └── MobileBottomNav.jsx
│   ├── common/
│   │   ├── ProtectedRoute.jsx   # Auth + role guard
│   │   ├── GuestRoute.jsx       # Redirects logged-in users to their dashboard
│   │   ├── Badges.jsx           # BloodGroupBadge, UrgencyBadge, StatusBadge, VerifiedBadge, AiBadge
│   │   ├── ConfirmModal.jsx
│   │   ├── ReasonModal.jsx
│   │   ├── EmptyState.jsx
│   │   └── LoadingSpinner.jsx
│   └── domain/
│       ├── HospitalSelect.jsx   # Searchable hospital picker + "Add unlisted hospital" modal
│       └── AiDisclaimer.jsx     # Mandatory medical disclaimer banner
└── pages/
    ├── public/
    │   ├── LandingPage.jsx
    │   ├── LoginPage.jsx
    │   ├── RegisterPage.jsx
    │   ├── ForgotPasswordPage.jsx
    │   └── ResetPasswordPage.jsx
    ├── shared/
    │   ├── ProfilePage.jsx
    │   └── NotificationsPage.jsx
    ├── donor/
    │   ├── DonorDashboardPage.jsx
    │   ├── DonorMatchedRequestsPage.jsx
    │   ├── DonorRequestDetailPage.jsx
    │   └── DonorDonationsPage.jsx
    ├── requester/
    │   ├── RequesterDashboardPage.jsx
    │   ├── NewRequestPage.jsx
    │   └── RequesterRequestDetailPage.jsx
    └── admin/
        ├── AdminDashboardPage.jsx
        ├── AdminUsersPage.jsx
        ├── AdminRequestsPage.jsx
        ├── AdminHospitalsPage.jsx
        ├── AdminAiLogsPage.jsx
        └── AdminAuditLogPage.jsx
```

---

## 3. Routing & Role-Based Navigation

| Route | Page | Access | Notes |
|---|---|---|---|
| `/` | `LandingPage` | Public | Fetches `GET /public/stats` |
| `/login` | `LoginPage` | Guest | Redirects authenticated users to role dashboard |
| `/register` | `RegisterPage` | Guest | Supports `?role=donor` or `?role=requester` |
| `/forgot-password` | `ForgotPasswordPage` | Guest | Calls `POST /auth/forgot-password` |
| `/reset-password` | `ResetPasswordPage` | Public | Reads `?token=...` query param |
| `/profile` | `ProfilePage` | Any logged-in | Profile, donor settings, password change, deactivate |
| `/notifications` | `NotificationsPage` | Any logged-in | All / Unread filter, mark read, mark all read |
| `/donor/dashboard` | `DonorDashboardPage` | `donor` | Availability toggle, KPIs, top matched requests |
| `/donor/requests` | `DonorMatchedRequestsPage` | `donor` | Full list of matched requests (Critical first) |
| `/donor/requests/:id` | `DonorRequestDetailPage` | `donor` | "I'm Going", requester phone reveal, cancel commitment |
| `/donor/donations` | `DonorDonationsPage` | `donor` | Commitment & donation history + cooldown countdown |
| `/requester/dashboard` | `RequesterDashboardPage` | `requester`, `donor`*, `admin` | Summary KPIs + My Requests table |
| `/requester/requests/new` | `NewRequestPage` | `requester`, `donor`*, `admin` | AI Request Assistant + Request form |
| `/requester/requests/:id` | `RequesterRequestDetailPage` | `requester`, `donor`*, `admin` | Request details, ranked donors, edit/cancel/rematch |
| `/admin/dashboard` | `AdminDashboardPage` | `admin` | KPIs, Recharts blood group chart, pending verifications |
| `/admin/users` | `AdminUsersPage` | `admin` | Filter/search users, Verify / Block / Unblock |
| `/admin/requests` | `AdminRequestsPage` | `admin` | View all requests, remove fake/duplicate with reason |
| `/admin/hospitals` | `AdminHospitalsPage` | `admin` | List, add, approve, edit hospitals |
| `/admin/ai-logs` | `AdminAiLogsPage` | `admin` | View Gemini AI logs & latency |
| `/admin/audit-log` | `AdminAuditLogPage` | `admin` | View `admin_actions` log |

> **\*Important Note on Donors Posting Requests (SRS FR-16):**
> SRS FR-16 specifies that donors can also submit a blood request for a family member (`"+ Request Blood"` appears in the Donor sidebar). **However, in the current backend (`backend/src/routes/requestRoutes.js`), `POST /requests` and `GET /requests/mine` use `authorize("requester", "admin")`.** Allow the UI route/sidebar link cleanly, and if the backend returns `403`, show a clear friendly toast/banner explaining that requester permission is not yet enabled for donor accounts on the API.

### Role Home Redirect Helper
- `donor` → `/donor/dashboard`
- `requester` → `/requester/dashboard`
- `admin` → `/admin/dashboard`

---

## 4. API Client & Error Handling (`services/api.js`)

### 4.1 Response & Error Format

All backend responses follow this exact envelope (`backend/src/utils/response.js` & `errorHandler.js`):

* **Success:**
  ```json
  { "success": true, "message": "optional", "data": { ... } }
  ```
* **Error:**
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Validation failed",
      "details": [{ "field": "email", "message": "email must be a valid email address" }]
    }
  }
  ```

### 4.2 Axios Interceptor Behavior
1. **Base URL:** `import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"`.
2. **Request Interceptor:** Read JWT token from `localStorage.getItem("lifelink_token") || sessionStorage.getItem("lifelink_token")` (depending on `"Keep me logged in"` checkbox) and attach `Authorization: Bearer <token>`.
3. **Response Interceptor:**
   - Unwrap `response.data` for clean service calls.
   - On HTTP `401` (except `/auth/login`), clear stored token, reset `AuthContext`, and redirect to `/login`.
   - Normalize errors into `{ status, code, message, fieldErrors }` where `fieldErrors` maps `error.details` (`[{ field, message }]`) into `{ [field]: message }` for instant inline form display!

---

## 5. Exact Backend API Contract & Known Gaps

**CRITICAL FOR IMPLEMENTATION:** Several endpoint paths in the implemented `backend/src/routes/` differ slightly from the earlier System Design PDF, and some Week 08–09 backend endpoints are not implemented yet. **Always call the implemented paths below**, and handle unimplemented endpoints gracefully.

### 5.1 Implemented Endpoints (Ready to Use Today)

#### Health & Public
* `GET /health` → `{ service, status, database, db_time }`
* `GET /public/stats` → `{ donors, active_requests, fulfilled_requests, blood_groups: [{ blood_group, eligible_donors }] }`

#### Auth (`/auth`)
* `POST /auth/register` — Body: `{ full_name, email, phone, password, role ("donor"|"requester"), gender?, date_of_birth?, district?, blood_group? (donor req), area?, latitude?, longitude?, last_donation_date? }` → Returns `201 { token, user, donor_profile }`.
* `POST /auth/login` — Body: `{ email, password }` → Returns `200 { token, user }`. *(Note: Backend currently validates `email` format only, not phone login yet.)*
* `POST /auth/logout` 🔒 → Revokes token (`token_version + 1`).
* `GET /auth/me` 🔒 → Current `req.user`.
* `POST /auth/forgot-password` — Body: `{ email }` → In development returns `{ reset_token, expires_at }`; in production `null`.
* `POST /auth/reset-password` — Body: `{ token, new_password }`.
* `PUT /auth/change-password` 🔒 — Body: `{ current_password, new_password }` → Returns `{ token }` (replace stored JWT with the new token!).

#### Users & Donors (`/users`, `/donors`)
* `GET /users/profile` 🔒 → `{ ...user, donor_profile? }` *(Note: path is `/users/profile`, NOT `/users/me`)*
* `PUT /users/profile` 🔒 — Body: `{ full_name?, phone?, gender?, date_of_birth?, district?, email_notifications? }`
* `GET /donors/me` 🔒 (`donor`) → Donor profile + `is_eligible`
* `PUT /donors/me` 🔒 (`donor`) — Body: `{ blood_group?, area?, latitude?, longitude?, is_available?, last_donation_date? }` *(Note: `latitude` & `longitude` must be sent together)*
* `PATCH /donors/me/availability` 🔒 (`donor`) — Body: `{ is_available: boolean }`
* `GET /donors/me/requests` 🔒 (`donor`) → List of matched requests ordered Critical-first *(Note: path is `/donors/me/requests`, NOT `/donors/me/matches`)*
* `GET /donors/me/responses` 🔒 (`donor`) → List of donor's responses (`contact_phone` included only when `status === 'going'`)
* `GET /donors/search` 🔒 (`requester`, `admin`) — Query: `{ blood_group?, district?, eligible_only?, page?, limit? }`

#### Hospitals (`/hospitals`)
* `GET /hospitals` (public / optionalAuth) — Query: `{ district?, q?, page?, limit? }`
* `GET /hospitals/:id` (public / optionalAuth)
* `POST /hospitals` 🔒 (`requester`, `admin`) — Body: `{ name, address?, district, latitude?, longitude?, phone? }` → Returns `201` (`status: 'pending'` if requester, `'approved'` if admin).
* `PATCH /hospitals/:id/approve` 🔒 (`admin`)

#### Blood Requests & Responses (`/requests`)
* `POST /requests` 🔒 (`requester`, `admin`) — Body: `{ hospital_id, patient_name, blood_group, units_needed (1-10), urgency ("normal"|"urgent"|"critical"), needed_by (ISO8601 future), contact_phone, notes? }` → Returns `201 { request, matched_donors }`.
* `GET /requests` 🔒 — Query: `{ page?, limit?, status?, blood_group?, urgency?, district? }` *(Non-admins can only query `open` / `in_progress`)*
* `GET /requests/mine` 🔒 (`requester`, `admin`) — Paginated own requests.
* `GET /requests/:id` 🔒 → Request details + `my_response` (for donors). `contact_phone` hidden unless owner, admin, or committed donor (`going`).
* `PUT /requests/:id` 🔒 (`owner`) — Body: `{ hospital_id?, patient_name?, units_needed?, urgency?, needed_by?, contact_phone?, notes? }`
* `PATCH /requests/:id/cancel` 🔒 (`owner`) — Cancels request and notifies going donors.
* `GET /requests/:id/matches` 🔒 (`owner`, `admin`) → Ranked matches array `{ match_id, donor_id, full_name, district, area, blood_group, distance_km, rank, score, reason, match_method, notified_at, total_donations, response_rate, response_status }`. **IMPORTANT:** Backend currently returns `full_name` here — use `maskName(full_name)` (e.g., `"Rahim Karim"` → `"Rahim K."`) in the UI to uphold SRS FR-33 / NFR-10!
* `POST /requests/:id/match` 🔒 (`owner`, `admin`) → Re-runs matching *(Note: path is `/requests/:id/match`, NOT `/rematch`)*.
* `POST /requests/:id/respond` 🔒 (`donor`) → "I'm Going" transaction → Returns `201 { response, request, contact_phone }`.
* `PATCH /requests/:id/respond/cancel` 🔒 (`donor`) — Body: `{ reason? }` → Cancels commitment & reopens request.
* `GET /requests/:id/responses` 🔒 (`owner`, `admin`) → Responses list (`donor_phone` shown only while `status === 'going'`).

#### Notifications (`/notifications`)
* `GET /notifications` 🔒 — Query: `{ page?, limit?, unread_only? }` → `{ items, unread_count, pagination }`
* `PATCH /notifications/read-all` 🔒
* `PATCH /notifications/:id/read` 🔒

#### Admin (`/admin`)
* `GET /admin/stats` 🔒 (`admin`) → `{ totals: { total_users, total_donors, total_requesters, blocked_users, unverified_users, total_requests, active_requests, fulfilled_requests, total_donations, pending_hospitals }, blood_groups: [{ blood_group, donors, eligible_donors, active_requests }] }`
* `GET /admin/users` 🔒 (`admin`) — Query: `{ role?, status?, q?, page?, limit? }`
* `PATCH /admin/users/:id/status` 🔒 (`admin`) — Body: `{ action: "verify" | "block" | "unblock", reason? }`
* `PATCH /admin/requests/:id/remove` 🔒 (`admin`) — Body: `{ reason }` (min 3 chars)
* `GET /admin/actions` 🔒 (`admin`) — Returns latest 50 audit log entries.

---

### 5.2 Endpoints Planned in System Design Not Yet on Backend

Build the UI cleanly for these features, and handle `404` / missing endpoint errors gracefully (e.g., disable action with `"Coming soon on API"` or fall back smoothly without crashing):

| Planned Feature | Expected Endpoint | Frontend Graceful Fallback Strategy |
|---|---|---|
| **AI Free-Text Parser** | `POST /ai/parse-request` | On 404/422/network error/timeout (>6s), show amber notice `"AI parser unavailable — please fill the form manually"` and focus the manual form. |
| **AI Re-rank** | `POST /ai/recommend` | `POST /requests/:id/match` already runs matching and returns ranked results (`match_method: "ai" | "fallback"`). |
| **Confirm Donation** | `POST /donations` | Show `"Confirm Donated"` button on committed donors; catch 404 gracefully if backend route isn't deployed yet. |
| **Mark No-Show** | `PATCH /responses/:id/no-show` | Show `"Did not arrive"` action on committed donors; catch 404 gracefully. |
| **Donation History** | `GET /donors/me/donations` | Fall back to filtering `GET /donors/me/responses` where `status === 'donated'` if `/donations` returns 404. |
| **Deactivate Account** | `DELETE /users/me` | Show confirmation modal requiring password; handle 404 with clear notice if not yet wired on backend. |
| **Admin AI Logs** | `GET /admin/ai-logs` | Render AI Logs table + KPI fallback to `"0 / N/A"` if 404. |
| **Create Admin / Edit Hospital** | `POST /admin/admins`, `PUT /hospitals/:id` | Include modals/forms wired to these endpoints with graceful error toast if 404. |

---

## 6. Client-Side Validation & Formatting Rules

Match `backend/src/validators/` so invalid data is caught immediately inline before hitting the server:

* **Full Name:** 3–100 characters.
* **Email:** Valid email, max 120 chars.
* **Phone (`contact_phone` / `phone`):** Bangladeshi mobile regex `/^(\+?880)?01[3-9]\d{8}$/` (e.g., `01712345678`).
* **Password:** 8–72 characters, at least 1 letter (`[A-Za-z]`) and 1 number (`\d`).
* **Donor Age:** `18` to `65` years old (derived from `date_of_birth`).
* **Blood Group:** `["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]`.
* **Units Needed:** Integer `1` to `10`.
* **Needed By:** Future date-time (`new Date(value) > new Date()`). Send ISO 8601 string.
* **AI Free-Text Box:** Max `500` characters.
* **Admin Reason (`remove` / `block`):** 3–255 characters.

### Formatting Utilities (`utils/formatters.js`)
* **Timezone (SRS NFR-25):** Display all dates/times in **Bangladesh Standard Time (`Asia/Dhaka`, `UTC+6`)** using `Intl.DateTimeFormat("en-BD", { timeZone: "Asia/Dhaka", ... })`.
* **Name Masking (SRS FR-33 / NFR-10):**
  ```js
  export function maskName(fullName = "") {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) return parts[0] || "Donor";
    return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
  }
  ```
* **Cooldown Countdown:** Compute days remaining until `next_eligible_date` (90 days male / 120 days female). Show `"Eligible"` when `next_eligible_date` is null or `<= today`.

---

## 7. Build & Verification Checklist

Before finishing frontend development, verify:
1. `npm run build` inside `frontend/` completes with **0 errors**.
2. Both `390px` (mobile) and `1440px` (desktop) layouts have no horizontal overflow and follow `design/ui-screens/13_mobile_screens.png`.
3. Every protected route redirects unauthenticated users to `/login` and enforces role access.
4. No phone numbers or unmasked donor names appear in request match lists before a donor taps `"I'm Going"`.
5. AI Request Assistant clearly marks AI-filled vs. missing fields and never auto-submits.
6. All `422` backend validation errors display inline under the corresponding input fields.
