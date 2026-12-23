# LifeLink AI – UI/UX Design Specification (`design.md`)

This document defines the complete visual design system, layout architecture, component specifications, and screen-by-screen blueprints for the **LifeLink AI** frontend. It is derived from [CSE4104-7C-T06_UIDesign.pdf](documentation/CSE4104-7C-T06_UIDesign.pdf), [CSE4104-7C-T06_SRS.pdf](documentation/CSE4104-7C-T06_SRS.pdf), and the reference high-fidelity mockups located in `design/ui-screens/`.

---

## 1. Visual Reference Assets

High-fidelity PNG mockups already exist in `design/ui-screens/`. Inspect them when fine-tuning layout proportions and spacing:

| File | Screen | Target User |
|---|---|---|
| `design/ui-screens/00_design_system.png` | Design System Sheet (Tokens & Components) | All |
| `design/ui-screens/01_landing.png` | Public Homepage | Guest Visitor |
| `design/ui-screens/02_login.png` | Login Page | All Users |
| `design/ui-screens/03_register.png` | Donor Registration Page | Guest Visitor |
| `design/ui-screens/03b_register_requester.png` | Requester Registration Page | Guest Visitor |
| `design/ui-screens/04_donor_dashboard.png` | Donor Dashboard | Donor |
| `design/ui-screens/05_requester_dashboard.png` | Requester Dashboard (My Requests) | Requester |
| `design/ui-screens/06_new_request_ai.png` | New Blood Request + AI Request Assistant | Requester |
| `design/ui-screens/07_ranked_donors_ai.png` | Request Details – AI-Ranked Donor List | Requester |
| `design/ui-screens/08_donor_request_going.png` | Matched Request – "I'm Going" Confirmation | Donor |
| `design/ui-screens/09_profile.png` | Profile & Account Settings | Donor / Requester |
| `design/ui-screens/10_notifications.png` | Notifications Page | All Logged-in Users |
| `design/ui-screens/11_admin_dashboard.png` | Admin Panel – Dashboard | Admin |
| `design/ui-screens/12_admin_users.png` | Admin Panel – User Management | Admin |
| `design/ui-screens/13_mobile_screens.png` | Responsive Mobile Screens (`390px`) | All Users |

User flow diagram: `design/user-flow/CSE4104-7C-T06_UserFlow.pdf`.

---

## 2. Core UX & Accessibility Principles

1. **Emergency Speed & Simplicity:** One primary action per screen (e.g., *Post Request*, *I'm Going*). A first-time requester must be able to submit a request in **at most 3 screens and under 2 minutes**.
2. **Mobile-First Responsiveness (`320px` – `1920px`):**
   - **Mobile (`< 640px`):** Persistent bottom tab bar (4 main destinations) + compact top header. All buttons/touch targets **≥ 40px–48px** height.
   - **Tablet (`640px – 1023px`):** Collapsible/drawer sidebar or compact two-column grids.
   - **Desktop (`≥ 1024px`):** Fixed left sidebar (`240px`) + top bar (`64px`) + scrollable content canvas.
3. **Clear, Trustworthy AI:**
   - Everything AI-related uses **AI Violet (`#6D28D9`)** + the **Sparkles** icon (`lucide-react`).
   - AI-populated form fields are tagged with an `AI` pill and violet border; missing required fields are highlighted in **Amber (`#B45309`)** with soft yellow background.
   - AI never submits requests on its own; users always review and confirm.
   - Every AI recommendation shows a one-sentence `"Why recommended"` reason box.
   - Show the mandatory medical disclaimer on AI donor results: *"AI helps rank donors only. Blood compatibility and donor fitness are confirmed by hospital staff."*
4. **Privacy by Design:**
   - Ranked donor lists show **masked names only** (e.g., `"Rahim K."`).
   - Phone numbers are **never** shown before a donor taps `"I'm Going"`.
5. **Accessibility (WCAG 2.1 AA):**
   - Status and urgency are always shown by **both colour and text** (never colour alone).
   - Visible keyboard focus outlines (`focus-visible:ring-2`).
   - Every icon-only button has an `aria-label` or visible label.

---

## 3. Design System Tokens

Tailwind CSS v4 `@theme` tokens are already configured in `frontend/src/index.css`:

### 3.1 Colour Palette

| Token / Role | Hex | Tailwind / CSS Usage | Semantic Meaning |
|---|---|---|---|
| **Primary (Blood Red)** | `#B91C1C` | `bg-brand` / `text-brand` | Primary buttons, blood group badges, critical urgency, logo mark |
| **Primary Dark** | `#991B1B` | `hover:bg-brand-dark` | Hover & pressed states for primary buttons |
| **Ink** | `#0F172A` | `text-ink` | Headings, primary body text |
| **Muted** | `#475569` | `text-slate-600` | Secondary labels, subtitles, metadata |
| **Page Background** | `#F8FAFC` | `bg-slate-50` | App canvas background |
| **Card Surface** | `#FFFFFF` | `bg-white border-slate-200` | Cards, panels, tables, inputs |
| **AI Violet** | `#6D28D9` | `bg-ai` / `text-ai` | AI assistant panel, AI buttons, AI score bars, AI badges |
| **AI Soft Tint** | `#F5F3FF` | `bg-violet-50 border-violet-200` | AI reason callout boxes, AI-filled input accents |
| **Success Green** | `#15803D` | `text-success` / `bg-green-50` | Available status, Going, Verified badge, Fulfilled, Verify/Unblock actions |
| **Warning Amber** | `#B45309` | `text-warning` / `bg-amber-50` | Urgent urgency, Pending status, Missing AI-parsed field highlight |
| **Info Blue** | `#1D4ED8` | `text-info` / `bg-blue-50` | In Progress status, Notified badge, Informational alerts |
| **Neutral / Closed** | `#64748B` | `text-slate-500 bg-slate-100` | Closed, Cancelled, Unavailable |

### 3.2 Typography (`Inter`)

Include `Inter` from Google Fonts in `frontend/index.html` (`400, 500, 600, 700, 800`):

| Level | Size | Weight | Usage |
|---|---|---|---|
| **Display** | `46px` (`text-[46px]` on desktop, `32px` mobile) | ExtraBold (`800`) | Public landing hero headline |
| **Heading 1** | `24px` (`text-2xl`) | Bold (`700`) | Top bar / page titles |
| **Heading 2** | `18px` (`text-lg`) | Bold (`700`) | Section headers |
| **Heading 3** | `15px` (`text-[15px]`) | Bold (`700`) | Card titles, table headers |
| **Body** | `14px` (`text-sm`) | Regular (`400`) / Medium (`500`) | Form inputs, lists, descriptions |
| **Caption** | `12px` (`text-xs`) | Regular (`400`) | Helper text, timestamps, field hints |

### 3.3 Spacing, Radii & Layout Grid

* **Spacing Grid:** `8px` base unit (`p-2`, `p-4`, `p-6`, `gap-4`, `gap-6`).
* **Card Radius:** `12px` (`rounded-xl`), `1px solid #E2E8F0` (`border border-slate-200`), `bg-white`.
* **Button & Input Radius:** `8px` (`rounded-lg`), minimum height `40px` (`h-10` or `py-2.5`).
* **Pill Badges:** `rounded-full px-2.5 py-0.5 text-xs font-semibold`.

---

## 4. Reusable UI Components

1. **App Shell (Authenticated Pages):**
   - **Left Sidebar (`w-60` on desktop):**
     - Top Brand Logo: Red square/circle droplet icon + `"LifeLink AI"`.
     - `MENU` section (max 6 items per role):
       - **Donor:** `Dashboard`, `Requests for Me` (with unread/match count badge), `My Donations`, `Notifications` (with unread badge), `My Profile`. Plus `QUICK ACTION`: `+ Request Blood`.
       - **Requester:** `Dashboard`, `+ New Request`, `My Requests`, `Notifications` (with unread badge), `My Profile`.
       - **Admin:** `Dashboard`, `Users` (with pending count badge), `Blood Requests`, `Hospitals`, `AI Logs`, `Audit Log`.
     - Bottom pinned links: `Settings`, `Log out`.
   - **Top Header Bar (`h-16 bg-white border-b border-slate-200`):**
     - Left: Page title (`H1` or `H2`) + short subtitle. On mobile, menu trigger / brand mark.
     - Right: Search input (`Search...`), Notification Bell icon button with red unread count pill, User Avatar initials circle + Full Name + Role/Blood Group subtitle.
   - **Mobile Bottom Tab Bar (`sm:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200`):**
     - 4 primary tabs with icon + short label (`Home`, `Requests`, `Donations`/`Alerts`, `Profile`).
2. **Buttons:**
   - **Primary (`bg-brand hover:bg-brand-dark text-white rounded-lg`):** Main CTA (`Request Blood`, `Create account`, `I'm Going`, `Save changes`, `Post request & find donors`).
   - **Secondary (`bg-white border border-slate-300 text-ink hover:bg-slate-50 rounded-lg`):** `View`, `Cancel request`, `Save draft`, `Become a Donor`.
   - **AI Action (`bg-ai hover:bg-violet-800 text-white rounded-lg`):** `Fill with AI`, `Find more donors`, `Try AI Assistant` (always accompanied by `<Sparkles />`).
   - **Success (`bg-success hover:bg-green-800 text-white rounded-lg`):** `Verify`, `Unblock`, `Call`, `Donated`.
   - **Danger Outlined (`border border-red-200 text-brand hover:bg-red-50 rounded-lg`):** `Deactivate`, `Block`, `I can't go – cancel commitment`.
3. **Badges & Chips:**
   - **Blood Group Pill:** Solid `#B91C1C` white text (`B+`, `O-`) or selectable chip group during registration/request creation.
   - **Urgency Badge:**
     - `Critical`: `#FEE2E2` bg, `#B91C1C` text
     - `Urgent`: `#FEF3C7` bg, `#B45309` text
     - `Normal`: `#F1F5F9` bg, `#475569` text
   - **Status Badge:**
     - `Open`: Amber (`#FEF3C7` / `#B45309`)
     - `In Progress` / `Notified`: Blue (`#DBEAFE` / `#1D4ED8`)
     - `Fulfilled` / `Going` / `Active` / `Verified`: Green (`#DCFCE7` / `#15803D`)
     - `Pending`: Amber (`#FEF3C7` / `#B45309`)
     - `Closed`: Slate (`#F1F5F9` / `#475569`)
     - `Blocked` / `Removed` / `Cancelled`: Red (`#FEE2E2` / `#B91C1C`)
4. **Form Input Variants:**
   - **Default:** `border-slate-300 focus:border-brand focus:ring-brand/20`.
   - **AI-Filled:** `border-violet-300 bg-violet-50/30` + small `AI` sparkle badge inside label row.
   - **Missing / Warning:** `border-amber-400 bg-amber-50/50` + `"Required"` / `"Missing – please add"` amber helper text.
5. **AI Reason Callout Box:**
   - `bg-violet-50 border border-violet-200 rounded-lg px-3 py-2 text-xs text-violet-900 flex items-center gap-2` with `<Sparkles className="text-ai shrink-0" size={14} />`.

---

## 5. Screen-by-Screen Blueprints

### 5.1 Public Homepage (`01_landing.png`) — `/`
* **Top Navbar:** Logo (`LifeLink AI`), anchor links (`How it works`, `Blood availability`, `Why donate`, `About`), right-side `Log in` (secondary) and `Register` (primary red).
* **Hero Section (2-column on desktop):**
  - Left: AI violet pill (`"AI-powered donor matching"`), Display headline `"Find the right blood donor in minutes, not hours."`, concise subtitle, two CTAs (`Request Blood` in primary red, `Become a Donor` in secondary white), and 3 trust signals below (`Verified donors`, `Phone shared only after accept`, `Cooldown tracked`).
  - Right: Illustrative preview card showing a sample AI-ranked emergency request (`Khulna Medical College Hospital · 2 bags B+ needed tonight · Critical`) with 3 masked ranked donors (`Rahim K. 92`, `Sadia R. 84`, `Tanvir H. 77`) and AI reasons.
* **Live Availability Strip (`"Available donors right now"`):**
  - Header with `"Live count by blood group · no personal data shown"` on left and `"{count} requests fulfilled"` in red on right (fetched from `GET /public/stats`).
  - 8 equal cards (`A+`, `A-`, `B+`, `B-`, `O+`, `O-`, `AB+`, `AB-`), each with a red blood group pill, bold count, and `"available"` caption.
* **How It Works (3 Cards):** `1. Post a request`, `2. AI finds donors`, `3. Donors respond`.
* **Why LifeLink AI (4 Feature Cards):** `AI donor matching` (violet icon), `Privacy first` (blue), `Automatic cooldown` (green), `Smart completion` (amber).
* **Footer:** Dark `#0F172A` bar with `"LifeLink AI · CSE4104-7C-T06 · NUBTK"` and right-aligned medical disclaimer.

### 5.2 Login Page (`02_login.png`) — `/login`
* **Split 50/50 Layout (full height on desktop; single column form on mobile):**
  - **Left Brand Panel (`bg-brand text-white p-10`):** Logo at top, `"Welcome back."`, subtitle, 3 checkmark benefits, and footer quote `"One donation can save up to three lives."`.
  - **Right Form Panel:** Centered form (`max-w-md`):
    - Heading `"Log in"`, subtitle `"Use your email or phone number"` (note: wire to email until backend supports phone login).
    - Email input, Password input with eye show/hide toggle and `"Forgot password?"` link (`/forgot-password`), `"Keep me logged in"` checkbox.
    - Full-width red `"Log in"` button.
    - Caption note: `"5 failed attempts pause login for 15 minutes"`.
    - Link: `"New to LifeLink AI? Create an account"` → `/register`.
* **Inline Forgot / Reset Password Pages (`/forgot-password`, `/reset-password`):** Same split layout for entering email and resetting password with token.

### 5.3 Registration Pages (`03_register.png`, `03b_register_requester.png`) — `/register`
* **Split Layout:** Same left `#B91C1C` brand panel (`"Join and save lives."` for Donor, `"Find blood fast."` for Requester).
* **Right Form Panel:**
  - Header `"Create your account"` + `"Step 1 of 1 · takes about 2 minutes"` (or `1 minute` for Requester).
  - **Role Selector Cards (`I want to`):** Two side-by-side selectable cards:
    - `Donate blood` (*Register as a Donor*)
    - `Request blood` (*Register as a Requester*)
  - **Shared Personal Fields (2-column grid):** `Full name`, `Phone number` (`017...`), `Email`, `Password`, `Gender` (`male`/`female`), `Date of birth`, `District`, `Area`.
  - **Conditional Section:**
    - **If Donor:** `"Donor details"` card (`Donor only` tag) with **8 selectable Blood Group pill buttons** (`A+`..`AB-`), `Last donation date` (optional, with helper `"Next eligible date is calculated automatically (90 / 120 days)"`), and `"Use my current location"` button (uses `navigator.geolocation` to populate `latitude`/`longitude`).
    - **If Requester:** Info box `"What you can do as a requester"` explaining AI Request Assistant, AI-ranked donors, and private contact.
  - Confirmation checkbox (`"I am 18 or older and my information is correct"` for Donor / `"I agree to use LifeLink AI only for real blood needs"` for Requester).
  - Red `"Create account"` button + `"Already have an account? Log in"`.

### 5.4 Donor Dashboard (`04_donor_dashboard.png`) — `/donor/dashboard`
* **Greeting Banner:** `"Good evening, {FirstName}"` + status summary (`"You are eligible to donate. {n} requests near you need {bloodGroup} blood."`) + right-aligned `Verified donor` (green) or `Unverified` (amber) pill.
* **4 KPI Stat Cards:**
  1. `Availability`: Bold `"Available"` / `"Unavailable"` + live green toggle switch (`PATCH /donors/me/availability`).
  2. `Eligibility`: Bold `"Eligible"` or `"In Cooldown"` + next eligible date / countdown subtitle.
  3. `Total donations`: Count + `"Last: {date}"` subtitle.
  4. `Response rate`: Percentage + green progress bar.
* **Main 2-Column Content (`2/3` left, `1/3` right):**
  - **Left — `"Requests for me"` Card:** Header with `AI matched` violet sparkle badge and subtitle `"Matched by AI · Critical first"`. List of matched request rows showing: Red blood group badge, Hospital name, Urgency badge (`Critical` / `Urgent` / `Normal`), Distance (`3.2 km`), Needed-by time, Units left (`2 of 2 left`), `View` button, and `"I'm Going"` button (red on `Critical` requests, outlined on others).
  - **Right Column (stacked):**
    1. **Active Commitment Card:** Shows either empty state (`"No active commitment. Tap 'I'm Going' on a request to help."`) OR the active accepted request with requester phone & link to details.
    2. **Donation History Card:** Header + `"View all"` link, showing last 3 donations (`date`, `hospital`).

### 5.5 Donor Profile & Settings (`09_profile.png`) — `/profile`
* **Left Summary Card:** Large initials avatar (`RK`), Full Name, `"Role · District"`, Blood group badge + Verified/Pending badge, key stats (`Member since`, `Total donations`, `Last donation`, `Next eligible`, `Response rate`).
* **Right Column Forms:**
  1. **Personal Information Card:** 2-column form (`Full name`, `Phone number`, `Email` read-only, `Date of birth`, `District`, `Area`) + top-right `"Save changes"` primary red button.
  2. **Donor Settings Card (for donors):** `Available for donation` toggle, `Blood group` selector (with caption `"Changing it needs admin re-verification"`), `Location` display + `"Update"` button (district/area/geolocation).
  3. **Notifications & Security Card:** `Email notifications` toggle (`"Urgent requests and cooldown reminders"`), `Password` row + `"Change"` button (opens change-password modal), and `Deactivate account` row in red at the bottom + `"Deactivate"` danger button.

### 5.6 Requester Dashboard (`05_requester_dashboard.png`) — `/requester/dashboard`
* **Header:** `"Hello, {FirstName}"` + subtitle `"Track your blood requests and see who is coming."` + right-aligned `"+ New Blood Request"` primary red button.
* **4 Summary KPI Cards:** `Active requests`, `Donors committed`, `Donors notified`, `Fulfilled`.
* **AI Assistant Promo Banner:** Soft violet tinted banner (`bg-violet-50 border-violet-200`) with sparkle icon: `"Need blood fast? Just paste your message."` + `"Try AI Assistant"` violet button.
* **My Requests Table:** Filter dropdown (`All status`) + columns: `ID` (`#2041`), `Group` (red pill), `Hospital`, `Urgency` badge, `Donors committed` (red progress bar + `1/2`), `Status` badge (`In Progress`, `Fulfilled`, `Open`, `Closed`), and `Open` button linking to Request Details.

### 5.7 New Blood Request + AI Request Assistant (`06_new_request_ai.png`) — `/requester/requests/new`
* **2-Column Layout (`40%` AI Assistant left, `60%` Form right):**
  - **Left — AI Request Assistant Panel (`border-violet-200`):**
    - Violet header with Sparkles icon: `"AI Request Assistant · Powered by Google Gemini"`.
    - Instruction text + Textarea (max `500` chars) with live character counter (`74 / 500 characters`) and violet `"Fill with AI"` button.
    - Extraction Summary Card (shown after AI parse): Green check summary (`"AI filled 6 fields in 2.1 s"`) listing extracted fields with checkmarks and any missing fields in amber (`"Contact phone · Missing – please add"`).
    - Privacy note below: `"Only the text you paste is sent to the AI. AI never posts a request by itself."`
  - **Right — Request Details Form:**
    - Fields: `Patient name`, `Blood group` (8 selectable pill buttons), `Units needed (bags)` (`1–10`), `Urgency` (3 segmented buttons: `Normal`, `Urgent`, `Critical`), `Hospital` (searchable dropdown from `/hospitals` + `"Add unlisted hospital"` option), `Needed by` (date-time picker), `Contact phone` (`01...`), `Notes (optional)`.
    - Fields filled by AI display the `AI` violet pill; missing required fields show amber border + helper message.
    - Info callout before submit: `"After posting, LifeLink AI finds compatible, available donors within 25 km and ranks them with AI."`
    - Bottom actions: `"Save draft"` (local/secondary) and `"Post request & find donors"` (primary red).
    - If duplicate warning is returned on submit, display a clear warning banner/alert.

### 5.8 Request Details & AI-Ranked Donor List (`07_ranked_donors_ai.png`) — `/requester/requests/:id`
* **Top Request Summary Card:** Large red blood group square (`B+`), `"Request #{id} · {units} bags for {patient_name}"`, Urgency badge, Status badge, metadata (`Hospital`, `Needed by`, `{n} donors notified`), and right-side commitment progress bar (`Donors committed 1/2` + `"Request closes automatically when 2 donors commit"`).
* **Section Header:** `"Recommended donors"` + `"Ranked by Gemini AI"` (or `"Rule-based fallback"`) + count/radius summary + `"Cancel request"` (secondary) + `"Find more donors"` (violet AI button). Also show `"Edit request"` when status is `open` and `units_committed === 0`.
* **Ranked Donor Cards (Ordered `#1`, `#2`, ...):**
  - Left: Rank circle (`#1` red for top rank, slate for others), Masked Name (`"Rahim K."`), Blood Group pill, Match type (`Exact match` green / `Compatible match` blue), `Verified` badge, Distance (`3.2 km`), and full-width violet `"Why recommended: ..."` box.
  - Right: AI Score (`92` + violet progress bar + `AI score` label), Response status badge (`Going` green / `Notified` blue), and **Phone number shown ONLY if status is `Going`** (otherwise `"Phone hidden"` with lock icon).
  - For committed (`Going`) donors, also provide requester actions: `"Donated"` (confirm donation) and `"Did not arrive"` (mark no-show) when supported by backend.
* **Bottom Footer Note:** Amber info icon + `"AI helps rank donors only. Blood compatibility and donor fitness are confirmed by hospital staff."`

### 5.9 Matched Request & "I'm Going" Confirmation (`08_donor_request_going.png`) — `/donor/requests/:id`
* **2-Column Layout (`60%` Left Details, `40%` Right Action/Confirmation Card):**
  - **Left — Request Facts Card:** Blood group badge, `"{units} bags of {group} needed"` + Urgency badge, `"Request #{id} · posted {time}"`, 2x2 grid (`Hospital`, `Distance from you`, `Needed by`, `Units` e.g. `1 of 2 still needed`), Hospital location map preview / coordinates summary, and violet `"Why you were matched"` box.
  - **Right — Action / Confirmation Card:**
    - *Before committing:* Primary red `"I'm Going"` button + privacy reassurance (`"Your phone number will be shared with the requester only after you tap I'm Going"`).
    - *After committing:* Green check icon + `"You're going – thank you!"`, `"The requester has your number and is expecting you"`, **Requester Contact Box** (Requester Name + Phone Number + green `"Call"` `tel:` button), checklist (`Bring your NID and eat before donating`, `Hospital staff will do the final check`), and secondary red-text `"I can't go – cancel commitment"` button (opens optional reason modal).
  - **Right Bottom — Request Progress Card:** `Donors committed` progress bar (`1 / 2`) + `"When {n} donors commit, others get 'No longer needed'."`

### 5.10 Notifications Page (`10_notifications.png`) — `/notifications`
* **Header:** `"Notifications"` + red count badge (`"{n} unread"`) + filter tabs (`All` | `Unread`) + `"Mark all as read"` button.
* **Notification List Items:** Clicking an item marks it as read (`PATCH /notifications/:id/read`) and navigates to the linked request (if `request_id` present). Unread items show a small red dot on the title.
* **Icon & Colour Coding by Type:**
  - `new_match`: Violet sparkle icon (`bg-violet-50 text-ai`)
  - `request_update`: Green check / info icon (`bg-green-50 text-success`)
  - `no_longer_needed`: Slate X icon (`bg-slate-100 text-slate-500`)
  - `cooldown_reminder`: Blue calendar icon (`bg-blue-50 text-info`)
  - `account`: Green shield/check icon (`bg-green-50 text-success`)

### 5.11 Admin Panel – Dashboard (`11_admin_dashboard.png`) — `/admin/dashboard`
* **5 KPI Cards:** `Total donors`, `Available now` (with in-cooldown subtext), `Open requests` (with critical count), `Fulfilled (30 days)`, `AI success rate` (violet icon + fallback % subtext).
* **Middle Row (3 Cards):**
  1. **Donors by Blood Group Bar Chart** (using `recharts` `<ResponsiveContainer>` + `<BarChart>`, blood-red bars `#B91C1C` for `A+` through `AB-`).
  2. **Requests by Status List:** Coloured dot + status name + count (`Open`, `In progress`, `Fulfilled`, `Closed`, `Removed`).
  3. **Pending Verification Queue:** List of unverified users with initials avatar, name, role/blood group/district, and quick green `"Verify"` button.
* **Bottom Row (2 Cards):**
  1. **Recent Admin Actions Table:** `Time`, `Action`, `Reason`, `Result` badge + `"Audit log"` link.
  2. **AI Performance Summary Card:** `Gemini` badge + metrics (`Donor ranking calls`, `Free-text parsing calls`, `Average response time`, `Fallback used`, `Invalid AI output`).

### 5.12 Admin Panel – User Management (`12_admin_users.png`) & Management Subpages
* **User Management (`/admin/users`):**
  - Search bar (`Search by name, email or phone`) + Filter dropdowns (`Role`, `Blood group`, `District`, `Status`).
  - Table: `User` (initials avatar + name + email), `Role`, `Blood group` (red pill), `District`, `Status` badge (`Pending` amber, `Active` green, `Blocked` red), `Actions` (`Verify` green, `Block` red, `Unblock` green).
  - **Mandatory Reason Modal:** Every Verify, Block, or Unblock action opens a confirmation modal requiring/capturing a `reason` saved to `admin_actions`.
  - Pagination footer (`Showing 1–7 of X users` + page buttons).
* **Additional Admin Pages (matching Sidebar):**
  - **Blood Requests (`/admin/requests`):** Filterable table of all requests with `"Remove"` action (requires reason, logged to audit log).
  - **Hospitals (`/admin/hospitals`):** List of approved & pending hospitals with `"Approve"`, `"Add Hospital"`, and `"Edit"` actions.
  - **AI Logs (`/admin/ai-logs`):** Filterable log of Gemini calls (`task`, `status`, `latency_ms`, `error_message`).
  - **Audit Log (`/admin/audit-log`):** Paginated table of all `admin_actions`.
