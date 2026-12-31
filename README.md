# LifeLink AI - AI-Powered Blood Donation Management System

CSE 4104 - Software Development III
Northern University of Business and Technology, Khulna

**Current stage:** Week 08 – AI Integration completed · Next: Week 09 Feature Completion

## Project Title

**LifeLink AI - AI-Powered Blood Donation Management System**

LifeLink AI is a web app that connects blood donors with patients in Bangladesh. When someone posts a blood request, the system uses AI (Gemini API) to suggest the best available donors based on blood group, location, urgency and availability. It also hides donors who donated recently and closes the request when enough donors have accepted.

## Team Information

- **Team Name:** CSE4104-7C-T06
- **Section:** 7C
- **Team Leader:** Tabassum Naima Ema
- **Course Instructor:** Md. Riaz Mahmud, Assistant Professor, Dept. of CSE
- **GitHub Repository:** https://github.com/TabassumEma/cse4104-7c-t06-LifeLink-AI

| Name | Student ID | Role |
|---|---|---|
| Tabassum Naima Ema | 11230321430 | Team Leader, AI Integration |
| Marzia Hasan Ritu | 11230321574 | Frontend, UI/UX Design |
| Lamia Sultana | 11230321401 | Backend, Database |
| Farha Afroz Oboni | 11230321427 | Frontend, Testing |

## Objectives

- Build one platform that connects blood donors with patients in Bangladesh
- Use AI (Gemini API) to recommend the most suitable available donors for each request
- Reduce the time needed to find a donor in an emergency
- Protect donor privacy by sharing phone numbers only after a donor accepts
- Track the donation cooldown automatically and remind donors when they can donate again
- Close a request automatically when enough donors have accepted
- Give admins tools to verify users, remove fake requests and monitor the system

## Features

- Registration and login for donors, requesters and admin (JWT + bcrypt)
- Create blood requests and track their status (Open, In Progress, Fulfilled, Closed)
- AI-based donor recommendation with a short reason for each donor
- AI reads a normal text request (English or Banglish) and fills the form automatically
- Donation cooldown: donor is hidden for 90 days (male) or 120 days (female) after donating
- "I'm Going" button: request closes when enough donors accept and reopens if someone cancels
- Donor phone number is shown only after they accept a request
- Notifications for new requests, status changes and cooldown reminders
- Donor dashboard and admin dashboard with blood group statistics
- Admin can verify or block users and remove fake requests

## System Design (Week 04)

- **Architecture:** 3-tier – React frontend → Express REST API (`/api/v1`) → PostgreSQL (Supabase), with Google Gemini API as the AI service
- **Database:** 11 tables – users, password_resets, donor_profiles, hospitals, blood_requests, donor_matches, request_responses, donations, notifications, admin_actions, ai_logs
- **API:** 44 planned endpoints (auth, users, donors, hospitals, requests, responses, donations, notifications, AI, admin, public)
- **AI:** donor ranking with reasons + free-text request parsing, with validation and a non-AI fallback

## Backend & Database (Week 06)

- **Database:** PostgreSQL hosted on **Supabase** – 11 tables with primary keys, 17 foreign keys, CHECK validations, enum types, indexes and row level security ([`database/schema.sql`](database/schema.sql))
- **Backend:** Node.js + Express 5 REST API, 40 endpoints under `/api/v1` ([endpoint list](backend/README.md#endpoints-40))
- **Authentication:** registration, login, logout, password reset – bcrypt (cost 12) + JWT, role-based access (donor / requester / admin)
- **Core APIs:** profile, donors, hospitals, blood requests, rule-based donor matching, "I'm Going" with auto-close / reopen, notifications, admin
- **Error handling:** express-validator on every input, one JSON error format, database errors mapped to 400/409, rate limiting
- **Testing:** Postman collection – 54 requests, 163 assertions, all passing ([`postman/`](postman/))
- **Report:** [Backend Progress Report](documentation/CSE4104-7C-T06_BackendProgress.pdf) · [Database Design](documentation/CSE4104-7C-T06_DatabaseDesign.pdf) · screenshots in [`documentation/screenshots/week06/`](documentation/screenshots/week06/)

Supabase dashboard screenshots:

| | |
|---|---|
| ![Schema Visualizer 1](documentation/screenshots/week06/13_supabase_schema_visualizer_1.png) | ![Schema Visualizer 2](documentation/screenshots/week06/14_supabase_schema_visualizer_2.png) |
| Schema Visualizer – donor_matches, donor_profiles, password_resets, request_responses, blood_requests | Schema Visualizer – blood_requests, hospitals, request_responses, donations, users |
| ![Schema Visualizer 3](documentation/screenshots/week06/15_supabase_schema_visualizer_3.png) | ![Table Editor users](documentation/screenshots/week06/16_supabase_table_editor_users.png) |
| Schema Visualizer – notifications, ai_logs, admin_actions, users | Table Editor – all 11 tables and the users table |
| ![Table Editor hospitals](documentation/screenshots/week06/17_supabase_table_editor_hospitals.png) | |
| Table Editor – hospitals table with seed data | |

## AI Features (Week 08)

Google Gemini (`gemini-3.5-flash-lite`) is called only from the backend. Prompts, tests and results are in [`ai/`](ai/).

- **AI Request Assistant:** write the need in Bangla, Banglish or English and press “AI দিয়ে পূরণ করুন”. AI fills the form and marks what is missing. The requester checks it and submits; AI never posts by itself.
- **AI donor ranking:** rules pick the eligible donors, then Gemini gives each one a score and a short reason. No names, phones or locations are sent for ranking.
- **Works without AI:** on a timeout (10 s), rate limit, network error or invalid answer, the form is filled by hand and donors are shown in rule-based order with a banner (`match_method`: `ai` or `fallback`).
- **Output validation:** wrong blood groups, unknown or duplicate donors, invalid phones and past times never reach the user or the database.
- **Prompt testing:** 3 versions of each prompt compared on 13 cases ([results](ai/README.md#prompt-test-results))
- **AI logs:** every call is saved in `ai_logs` and shown to the admin
- **Report:** [AI Integration Report](documentation/CSE4104-7C-T06_AIIntegrationReport.pdf) · [AI Workflow](documentation/CSE4104-7C-T06_AIWorkflow.pdf) · screenshots in [`documentation/screenshots/week08/`](documentation/screenshots/week08/)

| | |
|---|---|
| ![AI filled form](documentation/screenshots/week08/03_ai_filled_form.png) | ![AI ranked donors](documentation/screenshots/week08/05_ai_ranked_donors.png) |
| Form filled by AI from a Bangla message | Donors ranked by Gemini with reasons |

## Frontend & Integration (Week 07)

- **Frontend:** React 19 + Vite 8 + Tailwind CSS 4, React Router 7, Axios, Recharts ([`frontend/`](frontend/), [routes & structure](frontend/README.md))
- **Pages (22 routes):** landing, login, register, forgot/reset password, profile, notifications; donor dashboard, requests for me, request details with “I'm Going”, my donations; requester dashboard, my requests, new/edit request, request details with matched donors; admin dashboard, users, blood requests, hospitals, audit log
- **API integration:** auth, profile, donor profile/availability, hospitals, blood requests (create, list, edit, cancel, re-match), matches, responses, notifications, admin stats/users/requests/audit log – all data loaded live from the backend
- **Authentication:** JWT stored in local/session storage, Axios Bearer interceptor, protected and role-based routes, automatic logout on 401, guest-only auth pages
- **Validation & UX:** client-side validation that mirrors the backend rules, backend field errors shown under inputs, loading states, toasts, empty states, confirmation dialogs for cancel/block/remove/“I'm Going”
- **Responsive:** sidebar on desktop, slide-in menu + bottom navigation on mobile, tested at 1440px, 820px and 390px
- **Testing:** scripted end-to-end run with headless Chrome against the real API – 20 checks passing
- **Report:** [Frontend Progress Report](documentation/CSE4104-7C-T06_FrontendProgress.pdf) · [UI Screenshots](documentation/CSE4104-7C-T06_UI_Screenshots.pdf) · screenshots in [`documentation/screenshots/week07/`](documentation/screenshots/week07/)

| | |
|---|---|
| ![Requester request details](documentation/screenshots/week07/16_request_details_donor_going.png) | ![Donor I'm Going](documentation/screenshots/week07/24_im_going_success.png) |
| Requester – matched donors and committed donor | Donor – after pressing “I'm Going” |
| ![Admin dashboard](documentation/screenshots/week07/30_admin_dashboard.png) | ![Mobile donor dashboard](documentation/screenshots/week07/42_mobile_donor_dashboard.png) |
| Admin dashboard with blood-group chart | Mobile view |

## UI/UX Design (Week 05)

14 high-fidelity screens + design system – see [`design/`](design/) and the [UI Design document](documentation/CSE4104-7C-T06_UIDesign.pdf).

| | |
|---|---|
| ![Landing](design/ui-screens/01_landing.png) | ![AI Request Assistant](design/ui-screens/06_new_request_ai.png) |
| Landing page | New request with AI Request Assistant |
| ![AI ranked donors](design/ui-screens/07_ranked_donors_ai.png) | ![Admin dashboard](design/ui-screens/11_admin_dashboard.png) |
| AI-ranked donor list | Admin dashboard |

User flow: Landing → Registration / Login → Role dashboard → Feature → AI interaction → Results ([diagram](design/user-flow/CSE4104-7C-T06_UserFlow.pdf)).

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, Recharts, lucide-react |
| Backend | Node.js 24 LTS, Express 5, JWT, bcrypt, express-validator, helmet, node-cron, Nodemailer |
| Database | PostgreSQL 17 on Supabase (node-postgres `pg`) |
| AI | Google Gemini API (@google/genai) |
| Testing | Postman, Newman, Jest, Supertest |
| Deployment | Vercel (frontend), Render (backend), Supabase (PostgreSQL) |
| Tools | GitHub, Figma, draw.io, dbdiagram.io, VS Code |

## Repository Structure

```
cse4104-7c-t06-LifeLink-AI/
├── frontend/            # React + Vite + Tailwind app
│   ├── src/             # pages, components, context, services, utils
│   └── .env.example
├── backend/             # Node.js + Express REST API (/api/v1)
│   ├── src/             # routes, validators, controllers, services, models, middleware, utils, config
│   ├── scripts/         # db:setup, db:seed
│   └── .env.example
├── ai/                  # Gemini prompts, prompt tests and results
├── database/            # PostgreSQL schema.sql (11 tables), seed.sql, ERD (DBML)
├── postman/             # API collection (55 requests) + Newman test report
├── documentation/       # weekly PDFs, team info, development plan, backend progress report
│   ├── screenshots/     # week06 (backend/API tests), week07 (frontend UI), week08 (AI)
│   └── diagrams/        # architecture, ER, use case, activity, AI workflow (+ draw.io files)
├── diagrams/            # same diagrams (Week 04 location, kept for existing links)
│   └── drawio/          # editable draw.io files
├── design/              # UI screens, design system, user flow
├── LICENSE
└── README.md
```

## Project Setup

**Requirements:** Node.js 22 LTS (or newer), npm, Git, a Supabase project

```bash
# 1. Clone
git clone https://github.com/TabassumEma/cse4104-7c-t06-LifeLink-AI.git
cd cse4104-7c-t06-LifeLink-AI

# 2. Backend + database
cd backend
cp .env.example .env        # add DATABASE_URL (Supabase connection string), JWT_SECRET and GEMINI_API_KEY
npm install
npm run db:setup            # create the 11 tables in Supabase
npm run db:seed             # demo users (admin@lifelink.test / Password123)
# optional: database/seed_demo_requests.sql adds a demo blood request
npm run dev                 # check: http://localhost:5000/api/v1/health
npm run test:api            # run the Postman collection (in a second terminal)

# 3. (alternative) run database/schema.sql and seed.sql in the Supabase SQL Editor

# 4. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # open: http://localhost:5173
```

The Gemini key is free from [Google AI Studio](https://aistudio.google.com/apikey). Without it the app still works, using the rule-based fallback.

Never commit `.env` files – they are listed in `.gitignore`.

## Development Plan

| Week | Phase | Responsible |
|---|---|---|
| W05 | UI/UX design (Marzia: 6 screens, Oboni: 8 screens), user flow, development plan, tech setup | All |
| W06 | Backend: database, auth, core APIs, rule-based matching | Lamia (lead), Ema |
| W07 | Frontend: all screens connected to APIs, responsive | Marzia, Oboni |
| W08 | AI integration: Gemini ranking + free-text parsing, fallback | Ema (lead), Marzia |
| W09 | Feature completion: I'm Going, cooldown, notifications, admin panel | Lamia, Oboni, Ema |
| W10 | Testing & debugging | Oboni (lead), All |
| W11 | Deployment (Vercel, Render, Supabase) | Lamia (lead), Ema |
| W12 | Documentation | Ema (lead), All |
| W13 | Presentation preparation | All |
| W14 | Final presentation & viva | All |

Full plan with weekly tasks per member: [documentation/DEVELOPMENT_PLAN.md](documentation/DEVELOPMENT_PLAN.md)

## Documentation

- [Week 01 - Team Formation & Idea Selection](documentation/CSE4104-7C-T06_Week01.pdf)
- [Week 02 - Team Information Sheet](documentation/CSE4104-7C-T06_TeamInfo.pdf)
- [Week 02 - Project Proposal](documentation/CSE4104-7C-T06_Proposal.pdf)
- [Week 03 - SRS Document](documentation/CSE4104-7C-T06_SRS.pdf)
- [Week 04 - System Design Document](documentation/CSE4104-7C-T06_SystemDesign.pdf)
- [Week 05 - UI/UX Design Document](documentation/CSE4104-7C-T06_UIDesign.pdf)
- [Week 05 - Development Plan](documentation/CSE4104-7C-T06_DevelopmentPlan.pdf)
- [Week 06 - Backend Progress Report](documentation/CSE4104-7C-T06_BackendProgress.pdf)
- [Week 06 - Database Design Document](documentation/CSE4104-7C-T06_DatabaseDesign.pdf)
- [Week 07 - Frontend Progress Report](documentation/CSE4104-7C-T06_FrontendProgress.pdf)
- [Week 07 - UI Screenshots](documentation/CSE4104-7C-T06_UI_Screenshots.pdf)
- [Week 08 - AI Integration Report](documentation/CSE4104-7C-T06_AIIntegrationReport.pdf)
- [Week 08 - AI Workflow](documentation/CSE4104-7C-T06_AIWorkflow.pdf)
- Frontend specs: [design.md](design.md) (design system) · [frontend.md](frontend.md) (engineering guide)

## Diagrams

- [System Architecture Diagram](documentation/diagrams/CSE4104-7C-T06_ArchitectureDiagram.pdf)
- [ER Diagram](documentation/diagrams/CSE4104-7C-T06_ERDiagram.pdf)
- [Use Case Diagram (Updated)](documentation/diagrams/CSE4104-7C-T06_UseCaseDiagram.pdf)
- [Activity Diagrams](documentation/diagrams/CSE4104-7C-T06_ActivityDiagram.pdf)
- [AI Integration Workflow](documentation/diagrams/CSE4104-7C-T06_AIWorkflow.pdf)
- [User Flow](design/user-flow/CSE4104-7C-T06_UserFlow.pdf)

Editable draw.io sources: [documentation/diagrams/drawio/](documentation/diagrams/drawio/)

## Deployment Link

Not deployed yet (planned for Week 11).

## Screenshots

- Frontend UI screenshots (PDF): [CSE4104-7C-T06_UI_Screenshots.pdf](documentation/CSE4104-7C-T06_UI_Screenshots.pdf)
- UI design screens: [design/ui-screens/](design/ui-screens/)
- Backend, database and API testing: [documentation/screenshots/week06/](documentation/screenshots/week06/)

## License

[MIT](LICENSE)
