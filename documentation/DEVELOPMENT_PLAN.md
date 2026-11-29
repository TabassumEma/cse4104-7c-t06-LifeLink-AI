# LifeLink AI – Development Plan (Week 05)

Team CSE4104-7C-T06 · full version: `documentation/CSE4104-7C-T06_DevelopmentPlan.pdf`

## Roadmap

| Week | Due | Phase | Main tasks | Responsible |
|---|---|---|---|---|
| W05 | 30 Nov 2026 | UI/UX Design | UI designs, user flow, development plan, technology setup, repo structure and setup files | Marzia, Oboni (UI); Lamia (roadmap); Ema (repo, final plan) |
| W06 | 07 Dec 2026 | Backend Development | MySQL schema + seed data (Khulna hospitals, sample donors); auth (register, login, JWT, bcrypt, reset); users, donors, hospitals, requests APIs; rule-based matching without AI | Lamia (lead), Ema |
| W07 | 14 Dec 2026 | Frontend Development | React + Tailwind layout, auth pages, dashboards, request form, profile, notifications; connect APIs with loading / error / validation states; responsive design | Marzia, Oboni |
| W08 | 21 Dec 2026 | AI Integration | Gemini service, prompts and JSON validation; donor ranking with fallback; free-text parsing; ai_logs; AI Request Assistant and ranked-list UI; test prompts on 30 sample requests | Ema (lead), Marzia |
| W09 | 28 Dec 2026 | Feature Completion | “I’m Going” transaction, auto close / reopen, no-show, donation confirmation, cooldown, node-cron job, email notifications, full admin panel | Lamia, Oboni, Ema |
| W10 | 04 Jan 2027 | Testing & Debugging | Jest unit tests (matching, cooldown, completion), API tests, concurrent “I’m Going” test, mobile / tablet / desktop tests, security checks, bug fixing | Oboni (lead), All |
| W11 | 11 Jan 2027 | Deployment | Railway (MySQL), Render (backend), Vercel (frontend), environment variables, HTTPS, CORS, demo data, live link in README | Lamia (lead), Ema |
| W12 | 18 Jan 2027 | Documentation | Final report, API documentation, user manual with screenshots, README update | Ema (lead), All |
| W13 | 25 Jan 2027 | Presentation Preparation | Slides, demo script and demo data, rehearsal, viva questions | All |
| W14 | 01 Feb 2027 | Final Presentation & Viva | Live demo and viva | All |

## Team responsibilities

**Tabassum Naima Ema** – Team Leader & AI Integration
- AI integration: Gemini service, prompts, JSON validation, fallback ranking, free-text parsing, ai_logs
- Project management: repository setup, GitHub reviews and merges to development / main
- Documentation lead: weekly reports, final report and presentation

**Marzia Hasan Ritu** – Frontend Developer & UI/UX Designer
- UI design (Week 05): Public Homepage, Login, Donor and Requester Registration, Donor Dashboard, Donor Profile
- Landing, login, registration, requester dashboard, New Request with AI Assistant, AI-ranked donor list
- Responsive layout and API connection for her screens

**Lamia Sultana** – Backend Developer & Database Manager
- Database: MySQL schema, indexes, seed data, backups
- Backend: auth, all REST APIs, rule-based matching, “I’m Going” transaction, cooldown cron job, email
- API documentation (Postman) and deployment of backend + database

**Farha Afroz Oboni** – Frontend Developer & Tester
- Donor dashboard, matched request / I’m Going, donations, profile, notifications
- Admin panel UI: dashboard, users, requests, hospitals, logs (charts with Recharts)
- Testing lead: test cases, cross-device testing, bug list; user manual

## Weekly tasks

| Week | Ema | Marzia | Lamia | Oboni |
|---|---|---|---|---|
| W05 | Repository setup, user flow, final development plan, README | 6 UI screens (home, login, 2 registrations, donor dashboard, donor profile) | Technology setup plan, development roadmap | 8 UI screens (requester, AI, admin, mobile), design system |
| W06 | Request & matching APIs (with Lamia) | Frontend setup (Vite, Tailwind, router) | DB, auth, users, donors, hospitals APIs | Postman tests for each API |
| W07 | Review PRs, API integration help | Public, auth and requester screens | API fixes, validation, CORS | Donor, profile and notification screens |
| W08 | Gemini ranking + parsing, prompts | AI Assistant and ranked-list UI | AI endpoints wiring, ai_logs table | AI test set (30 samples), UI tests |
| W09 | Notification rules, email templates | UI polish, empty / error states | I’m Going, cooldown, cron, admin APIs | Admin panel UI |
| W10 | AI accuracy check, fixes | Responsive fixes | Unit tests (Jest), concurrency test | Test plan, bug list, re-testing |
| W11 | Frontend deploy (Vercel) | Production build checks | Backend (Render) + MySQL (Railway) | Live system testing |
| W12 | Final report | Screenshots, UI section | API documentation | User manual |
| W13 | Slides, demo script | Demo UI walkthrough | Backend / AI demo part | Rehearsal, viva Q&A list |
| W14 | Presentation & viva | Presentation & viva | Presentation & viva | Presentation & viva |

## Way of working

- One branch per feature (`feature/...`) → pull request to `development` → review by another member → merge to `main` at the end of each week
- Weekly team meeting every Saturday
