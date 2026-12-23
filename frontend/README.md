# Frontend – React 19 + Vite + Tailwind CSS

LifeLink AI web client. It talks to the Express REST API in [`../backend`](../backend) (`/api/v1`).

## Run

```bash
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev               # http://localhost:5173  (backend must be running)
npm run build             # production build in dist/
```

Demo accounts (created by `npm run db:seed` in the backend, password `Password123`):
`admin@lifelink.test`, `requester@lifelink.test`, `donor1@lifelink.test` … `donor12@lifelink.test`.

## Structure

```
src/
├── App.jsx                # routes + role guards (pages are lazy-loaded)
├── context/               # AuthContext (JWT session, login/register/logout), ToastContext
├── services/              # Axios client (api.js) + one module per API area
│   ├── api.js             # base URL, Bearer token, 401 → auto logout, error normalising
│   ├── authService.js     userService.js     donorService.js
│   ├── requestService.js  hospitalService.js notificationService.js
│   └── adminService.js    publicService.js
├── components/
│   ├── common/            # Button, Input/Select, Card, Badge, Modal, ConfirmDialog, Toggle,
│   │                      # Loader, EmptyState, Pagination, RouteGuards
│   ├── layout/            # AppShell, Sidebar, TopBar/PublicNavbar, MobileBottomNav, AuthSplitLayout
│   └── requests/          # RequestCard, RequestProgress
├── pages/
│   ├── public/            # Landing, Login, Register, Forgot / Reset password
│   ├── donor/             # Dashboard, Requests for me, Request details (“I'm Going”), My donations
│   ├── requester/         # Dashboard, My requests, New / Edit request, Request details + matched donors
│   ├── admin/             # Dashboard (chart), Users, Blood requests, Hospitals, Audit log
│   └── shared/            # Profile, Notifications
└── utils/                 # validators, formatters (Bangladesh time), blood-group helpers
```

## Routes

| Path | Access | Page |
|---|---|---|
| `/` | public | Landing page with live stats |
| `/login`, `/register`, `/forgot-password` | guests only | Auth pages |
| `/reset-password` | public | Reset password with token |
| `/profile`, `/notifications` | any logged-in user | Profile & settings, notifications |
| `/donor/dashboard`, `/donor/requests`, `/donor/requests/:id`, `/donor/donations` | donor | Donor area |
| `/requester/dashboard`, `/requester/requests`, `/requester/requests/new`, `/requester/requests/:id`, `/requester/requests/:id/edit` | requester, admin | Requester area |
| `/admin/dashboard`, `/admin/users`, `/admin/requests`, `/admin/hospitals`, `/admin/audit-log`, `/admin/ai-logs` | admin | Admin panel (AI logs: Week 08) |

Unknown paths redirect to `/`. A user who opens a page for another role is sent to their own dashboard.

## Authentication flow

1. Login/Register calls `POST /auth/login` or `/auth/register` and receives a JWT.
2. The token is stored in `localStorage` (“Remember me”) or `sessionStorage`, and the Axios interceptor sends it as `Authorization: Bearer …`.
3. On page load `AuthContext` checks the session with `GET /users/profile`.
4. `ProtectedRoute` blocks guests (redirect to `/login`, then back to the requested page after login) and wrong roles.
5. Any `401` response (expired, invalid, or revoked token) clears the session and shows “Your session expired”.
6. Logout calls `POST /auth/logout` (the server increments `token_version`) and clears local storage.
