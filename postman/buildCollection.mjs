// Generates the Postman collection (CSE4104-7C-T06_APICollection.json) used for API testing.
// Each request has Postman tests (status code + response checks) and saves variables
// (tokens, ids) for the next requests, so the whole folder runs top-to-bottom in
// Postman's Collection Runner or with Newman:  npm run test:api  (from backend/)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

// [folder, name, method, path, auth (token variable | null), body | null, expected status, extra test lines]
const save = (v, expr) => `pm.collectionVariables.set("${v}", ${expr});`;
const has = (expr, label) => `pm.test("${label}", () => pm.expect(${expr}).to.be.ok);`;
const errCode = (code) => `pm.test("error code is ${code}", () => pm.expect(json.error.code).to.eql("${code}"));`;

const donorBody = {
  full_name: "Ema Test Donor",
  email: "donor.{{run}}@lifelink.test",
  phone: "017{{phone8}}",
  password: "Donor1234",
  role: "donor",
  gender: "female",
  date_of_birth: "2001-05-14",
  district: "Khulna",
  blood_group: "O-",
  area: "Sonadanga",
  latitude: 22.8205,
  longitude: 89.5512,
};
const requesterBody = {
  full_name: "Lamia Test Requester",
  email: "requester.{{run}}@lifelink.test",
  phone: "018{{phone8}}",
  password: "Request1234",
  role: "requester",
  gender: "female",
  district: "Khulna",
};
const requestBody = {
  hospital_id: "{{hospital_id}}",
  patient_name: "Karim Mia",
  blood_group: "A+",
  units_needed: 2,
  urgency: "urgent",
  needed_by: "{{needed_by}}",
  contact_phone: "01811223344",
  notes: "Surgery at 3 PM, please come to ward 5",
};

const steps = [
  ["01 Health", "Health check (API + database)", "GET", "/health", null, null, 200,
    [has(`json.data.database === "connected"`, "database connected")]],

  ["02 Authentication", "Register donor", "POST", "/auth/register", null, donorBody, 201,
    [has("json.data.token", "JWT returned"), has("!json.data.user.password_hash", "password hash not exposed"),
     has(`json.data.donor_profile.blood_group === "O-"`, "donor profile created"),
     save("donor_token", "json.data.token"), save("donor_user_id", "json.data.user.user_id")]],
  ["02 Authentication", "Register – duplicate email/phone (409)", "POST", "/auth/register", null, donorBody, 409, [errCode("CONFLICT")]],
  ["02 Authentication", "Register – invalid input (422)", "POST", "/auth/register", null,
    { full_name: "A", email: "not-an-email", phone: "12345", password: "short", role: "admin" }, 422,
    [errCode("VALIDATION_ERROR"), has("json.error.details.length >= 5", "lists every invalid field")]],
  ["02 Authentication", "Register – donor under 18 (422)", "POST", "/auth/register", null,
    { ...donorBody, email: "young.{{run}}@lifelink.test", phone: "016{{phone8}}", date_of_birth: "2015-01-01" }, 422,
    [has(`json.error.details.some(d => d.field === "date_of_birth")`, "age rule enforced")]],
  ["02 Authentication", "Register requester", "POST", "/auth/register", null, requesterBody, 201,
    [save("requester_token", "json.data.token"), has(`json.data.user.role === "requester"`, "role is requester")]],
  ["02 Authentication", "Login – wrong password (401)", "POST", "/auth/login", null,
    { email: "donor.{{run}}@lifelink.test", password: "Wrong1234" }, 401, [errCode("UNAUTHORIZED")]],
  ["02 Authentication", "Login donor", "POST", "/auth/login", null,
    { email: "donor.{{run}}@lifelink.test", password: "Donor1234" }, 200,
    [has("json.data.token.split('.').length === 3", "JWT has 3 parts"), save("donor_token", "json.data.token")]],
  ["02 Authentication", "Login admin (seeded)", "POST", "/auth/login", null,
    { email: "admin@lifelink.test", password: "{{seed_password}}" }, 200,
    [save("admin_token", "json.data.token"), has(`json.data.user.role === "admin"`, "role is admin")]],
  ["02 Authentication", "Current user (GET /auth/me)", "GET", "/auth/me", "donor_token", null, 200,
    [has(`json.data.role === "donor"`, "token identifies donor")]],
  ["02 Authentication", "Protected route without token (401)", "GET", "/users/profile", null, null, 401, [errCode("UNAUTHORIZED")]],
  ["02 Authentication", "Protected route with fake token (401)", "GET", "/users/profile", "fake_token", null, 401, [errCode("UNAUTHORIZED")]],

  ["03 User Profile", "Get profile", "GET", "/users/profile", "donor_token", null, 200,
    [has("json.data.donor_profile", "includes donor profile"), has("!json.data.password_hash", "no password hash")]],
  ["03 User Profile", "Update profile", "PUT", "/users/profile", "donor_token", { full_name: "Ema Updated Donor", district: "Khulna" }, 200,
    [has(`json.data.full_name === "Ema Updated Donor"`, "name updated")]],
  ["03 User Profile", "Update profile – forbidden field (422)", "PUT", "/users/profile", "donor_token", { role: "admin" }, 422,
    [errCode("VALIDATION_ERROR")]],

  ["04 Donors", "Get my donor profile", "GET", "/donors/me", "donor_token", null, 200, [has("json.data.is_eligible === true", "eligible to donate")]],
  ["04 Donors", "Update donor profile (location)", "PUT", "/donors/me", "donor_token", { area: "Boyra", latitude: 22.8295, longitude: 89.5378 }, 200,
    [has(`json.data.area === "Boyra"`, "area updated")]],
  ["04 Donors", "Set availability", "PATCH", "/donors/me/availability", "donor_token", { is_available: true }, 200,
    [has("json.data.is_available === true", "available")]],
  ["04 Donors", "Search donors – donor role (403)", "GET", "/donors/search?blood_group=O%2B", "donor_token", null, 403, [errCode("FORBIDDEN")]],
  ["04 Donors", "Search donors (requester, phone hidden)", "GET", "/donors/search?blood_group=O%2B&eligible_only=true", "requester_token", null, 200,
    [has("json.data.items.every(d => d.phone === undefined)", "phone numbers hidden")]],

  ["05 Hospitals", "List hospitals (public)", "GET", "/hospitals?district=Khulna", null, null, 200,
    [has("json.data.items.length > 0", "hospitals found"), save("hospital_id", "json.data.items[0].hospital_id")]],
  ["05 Hospitals", "Get hospital – not found (404)", "GET", "/hospitals/999999", null, null, 404, [errCode("NOT_FOUND")]],
  ["05 Hospitals", "Add hospital (requester → pending)", "POST", "/hospitals", "requester_token",
    { name: "Test Clinic {{run}}", address: "Khan Jahan Ali Road", district: "Khulna", latitude: 22.81, longitude: 89.56, phone: "01712000000" }, 201,
    [has(`json.data.status === "pending"`, "waits for admin approval"), save("pending_hospital_id", "json.data.hospital_id")]],
  ["05 Hospitals", "Approve hospital (admin)", "PATCH", "/hospitals/{{pending_hospital_id}}/approve", "admin_token", null, 200,
    [has(`json.data.status === "approved"`, "approved")]],

  ["06 Blood Requests", "Create request – donor role (403)", "POST", "/requests", "donor_token", requestBody, 403, [errCode("FORBIDDEN")]],
  ["06 Blood Requests", "Create request – invalid (422)", "POST", "/requests", "requester_token",
    { hospital_id: 0, blood_group: "C+", units_needed: 50, urgency: "asap", needed_by: "2020-01-01T00:00:00Z", contact_phone: "123" }, 422,
    [has("json.error.details.length >= 6", "lists every invalid field")]],
  ["06 Blood Requests", "Create request (auto-matches donors)", "POST", "/requests", "requester_token", requestBody, 201,
    [has(`json.data.request.status === "open"`, "status open"), has("json.data.matched_donors > 0", "donors matched"),
     save("request_id", "json.data.request.request_id")]],
  ["06 Blood Requests", "List active requests (feed)", "GET", "/requests?blood_group=A%2B", "donor_token", null, 200,
    [has("json.data.items.every(r => r.contact_phone === undefined)", "contact phone hidden from donors")]],
  ["06 Blood Requests", "List my requests", "GET", "/requests/mine", "requester_token", null, 200, [has("json.data.items.length >= 1", "has my request")]],
  ["06 Blood Requests", "Get request by id", "GET", "/requests/{{request_id}}", "requester_token", null, 200, [has("json.data.contact_phone", "owner sees phone")]],
  ["06 Blood Requests", "Update request", "PUT", "/requests/{{request_id}}", "requester_token", { urgency: "critical", notes: "Now critical" }, 200,
    [has(`json.data.urgency === "critical"`, "urgency updated")]],
  ["06 Blood Requests", "Update request – not owner (403)", "PUT", "/requests/{{request_id}}", "admin_token", { notes: "x" }, 403, [errCode("FORBIDDEN")]],
  ["06 Blood Requests", "Get matched donors (Gemini ranking, rules as fallback)", "GET", "/requests/{{request_id}}/matches", "requester_token", null, 200,
    [has("json.data.length > 0", "ranked donors"), has("json.data[0].rank === 1 && json.data[0].reason", "rank and reason given"),
     has(`json.data.every(d => ["A+","A-","O+","O-"].includes(d.blood_group))`, "only compatible blood groups"),
     has(`json.data.every(d => ["ai", "fallback"].includes(d.match_method))`, "match method saved"),
     has("json.data.every((d, i) => d.rank === i + 1)", "ranks are 1, 2, 3 ...")]],
  ["06 Blood Requests", "Run matching again", "POST", "/requests/{{request_id}}/match", "requester_token", null, 200,
    [has("json.data.length > 0 && json.data.every((d, i) => d.rank === i + 1)", "new ranking without duplicates")]],
  ["06 Blood Requests", "Donor's matched requests", "GET", "/donors/me/requests", "donor_token", null, 200,
    [has("json.data.some(r => r.request_id == pm.collectionVariables.get('request_id'))", "new request matched to donor")]],

  ["07 I'm Going", "Donor accepts request", "POST", "/requests/{{request_id}}/respond", "donor_token", null, 201,
    [has(`json.data.request.status === "in_progress"`, "request in progress"), has("json.data.contact_phone", "contact phone shared with donor")]],
  ["07 I'm Going", "Accept again (409)", "POST", "/requests/{{request_id}}/respond", "donor_token", null, 409, [errCode("CONFLICT")]],
  ["07 I'm Going", "Responses (requester sees donor phone)", "GET", "/requests/{{request_id}}/responses", "requester_token", null, 200,
    [has("json.data[0].donor_phone", "donor phone visible after accept")]],
  ["07 I'm Going", "Donor cancels", "PATCH", "/requests/{{request_id}}/respond/cancel", "donor_token", { reason: "Feeling unwell" }, 200,
    [has(`json.data.request.status === "open"`, "request reopened")]],

  ["08 Notifications", "List notifications", "GET", "/notifications", "requester_token", null, 200,
    [has("json.data.unread_count >= 2", "accept + cancel notifications received")]],
  ["08 Notifications", "Mark all as read", "PATCH", "/notifications/read-all", "requester_token", null, 200, []],

  ["09 Admin", "Admin stats – requester (403)", "GET", "/admin/stats", "requester_token", null, 403, [errCode("FORBIDDEN")]],
  ["09 Admin", "Admin dashboard stats", "GET", "/admin/stats", "admin_token", null, 200, [has("json.data.blood_groups.length === 8", "8 blood groups")]],
  ["09 Admin", "List users", "GET", "/admin/users?role=donor&limit=5", "admin_token", null, 200, [has("json.data.pagination.total > 0", "users found")]],
  ["09 Admin", "Verify user", "PATCH", "/admin/users/{{donor_user_id}}/status", "admin_token", { action: "verify" }, 200,
    [has("json.data.is_verified === true", "verified")]],
  ["09 Admin", "Admin action log", "GET", "/admin/actions", "admin_token", null, 200, [has(`json.data[0].action_type === "verify"`, "logged")]],
  ["09 Admin", "Public stats (no login)", "GET", "/public/stats", null, null, 200, [has("json.data.donors > 0", "donor count")]],

  ["10 Password & Logout", "Forgot password", "POST", "/auth/forgot-password", null, { email: "donor.{{run}}@lifelink.test" }, 200,
    [save("reset_token", "json.data && json.data.reset_token")]],
  ["10 Password & Logout", "Reset password", "POST", "/auth/reset-password", null, { token: "{{reset_token}}", new_password: "NewDonor1234" }, 200, []],
  ["10 Password & Logout", "Reuse reset token (400)", "POST", "/auth/reset-password", null, { token: "{{reset_token}}", new_password: "Other1234" }, 400, []],
  ["10 Password & Logout", "Old token revoked after reset (401)", "GET", "/users/profile", "donor_token", null, 401, []],
  ["10 Password & Logout", "Login with new password", "POST", "/auth/login", null,
    { email: "donor.{{run}}@lifelink.test", password: "NewDonor1234" }, 200, [save("donor_token", "json.data.token")]],
  ["10 Password & Logout", "Logout", "POST", "/auth/logout", "donor_token", null, 200, []],
  ["10 Password & Logout", "Token rejected after logout (401)", "GET", "/users/profile", "donor_token", null, 401, [errCode("UNAUTHORIZED")]],
  ["10 Password & Logout", "Requester cancels request", "PATCH", "/requests/{{request_id}}/cancel", "requester_token", null, 200,
    [has(`json.data.status === "cancelled"`, "cancelled")]],
];

const folders = new Map();
for (const [folder, name, method, urlPath, auth, body, status, tests] of steps) {
  const [p, qs] = urlPath.split("?");
  const item = {
    name,
    event: [{
      listen: "test",
      script: { type: "text/javascript", exec: [
        `pm.test("status is ${status}", () => pm.response.to.have.status(${status}));`,
        "const json = pm.response.json();",
        `pm.test("success flag is ${status < 400}", () => pm.expect(json.success).to.eql(${status < 400}));`,
        ...tests,
      ] },
    }],
    request: {
      method,
      header: body ? [{ key: "Content-Type", value: "application/json" }] : [],
      url: {
        raw: `{{base_url}}${urlPath}`,
        host: ["{{base_url}}"],
        path: p.split("/").filter(Boolean),
        ...(qs ? { query: qs.split("&").map((kv) => { const [key, value] = kv.split("="); return { key, value }; }) } : {}),
      },
      ...(auth ? { auth: { type: "bearer", bearer: [{ key: "token", value: `{{${auth}}}`, type: "string" }] } } : { auth: { type: "noauth" } }),
      ...(body ? { body: { mode: "raw", raw: JSON.stringify(body, null, 2).replace(/"\{\{hospital_id\}\}"/, "{{hospital_id}}"), options: { raw: { language: "json" } } } } : {}),
    },
  };
  if (!folders.has(folder)) folders.set(folder, []);
  folders.get(folder).push(item);
}

// The first request starts a fresh run (new unique emails/phones) every time the collection is run
const firstItem = [...folders.values()][0][0];
firstItem.event.push({
  listen: "prerequest",
  script: { type: "text/javascript", exec: [
    "const run = String(Date.now());",
    "pm.collectionVariables.set('run', run);",
    "pm.collectionVariables.set('phone8', run.slice(-8));",
    "pm.collectionVariables.set('needed_by', new Date(Date.now() + 2 * 864e5).toISOString());",
  ] },
});

const collection = {
  info: {
    name: "LifeLink AI API – CSE4104-7C-T06",
    description: "Week 06 backend API tests for LifeLink AI (Node.js + Express + Supabase PostgreSQL). " +
      "Run the folders in order (Collection Runner) – requests save tokens and ids for later requests. " +
      "Requires the seeded admin account (npm run db:seed).",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  event: [{
    listen: "prerequest",
    script: { type: "text/javascript", exec: [
      "if (!pm.collectionVariables.get('run')) {",
      "  const run = String(Date.now());",
      "  pm.collectionVariables.set('run', run);",
      "  pm.collectionVariables.set('phone8', run.slice(-8));",
      "  pm.collectionVariables.set('needed_by', new Date(Date.now() + 2 * 864e5).toISOString());",
      "}",
    ] },
  }],
  variable: [
    { key: "base_url", value: "http://localhost:5000/api/v1" },
    { key: "seed_password", value: "Password123" },
    { key: "fake_token", value: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOjF9.invalid" },
    { key: "run", value: "" },
  ],
  item: [...folders].map(([name, item]) => ({ name, item })),
};

const out = path.join(here, "CSE4104-7C-T06_APICollection.json");
fs.writeFileSync(out, JSON.stringify(collection, null, 2) + "\n");
console.log(`Wrote ${steps.length} requests in ${folders.size} folders → ${path.relative(process.cwd(), out)}`);
