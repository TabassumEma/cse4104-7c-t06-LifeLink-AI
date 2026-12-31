import { BLOOD_GROUPS } from "../utils/blood.js";

// Nothing from the model reaches the database or the user before it passes these checks.

const BD_PHONE = /^(?:\+?880?)?(01[3-9]\d{8})$/;
const URGENCIES = ["normal", "urgent", "critical"];

// Removes ```json fences or text around the JSON
export function cleanJsonText(text) {
  const t = String(text ?? "").replace(/```(?:json)?/gi, "").trim();
  const start = t.search(/[{[]/);
  if (start === -1) return "";
  const end = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  return end > start ? t.slice(start, end + 1) : t.slice(start);
}

// One line of plain text, without markdown, up to max characters
export function cleanText(value, max) {
  if (typeof value !== "string") return null;
  const t = value.replace(/[*_`#<>]/g, "").replace(/\s+/g, " ").trim();
  if (!t || /^(null|none|n\/a|unknown|not (given|mentioned|specified))$/i.test(t)) return null;
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

const englishDigits = (s) => String(s).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));

const validBloodGroup = (v) => {
  const g = String(v ?? "").toUpperCase().replace(/\s/g, "").replace(/[−–]/g, "-");
  return BLOOD_GROUPS.includes(g) ? g : null;
};
const validUnits = (v) => {
  const n = typeof v === "number" || typeof v === "string" ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
};
const validPhone = (v) => englishDigits(v ?? "").replace(/[\s()-]/g, "").match(BD_PHONE)?.[1] ?? null;

// Must be a real future time within the next 60 days; text without an offset is Bangladesh time
function validNeededBy(v, now) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return null;
  const date = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(v) ? v : `${v}+06:00`);
  const ms = date.getTime();
  return !Number.isNaN(ms) && ms > now.getTime() && ms < now.getTime() + 60 * 864e5 ? date.toISOString() : null;
}

const REQUIRED = ["patient_name", "blood_group", "units", "hospital", "urgency", "needed_by", "contact_phone"];

// Returns the cleaned request, or null when nothing useful was found.
// A wrong value becomes null and its field is listed in "missing", so the requester fills it in.
export function validateParsedRequest(raw, { hospitals = [], now = new Date() } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const hospital = hospitals.find((h) => h.hospital_id === Number(raw.hospital_id));
  const urgency = String(raw.urgency ?? "").toLowerCase();
  const data = {
    patient_name: cleanText(raw.patient_name, 100),
    blood_group: validBloodGroup(raw.blood_group),
    units: validUnits(raw.units),
    hospital_id: hospital?.hospital_id ?? null,
    hospital: hospital?.name ?? cleanText(raw.hospital, 150),
    urgency: URGENCIES.includes(urgency) ? urgency : null,
    needed_by: validNeededBy(raw.needed_by, now),
    contact_phone: validPhone(raw.contact_phone),
    notes: cleanText(raw.notes, 200),
  };
  const useful = ["patient_name", "blood_group", "units", "hospital", "needed_by", "contact_phone"].some((k) => data[k] !== null);
  if (!useful) return null;
  data.missing = REQUIRED.filter((k) => (k === "hospital" ? data.hospital_id === null : data[k] === null));
  return data;
}

// Keeps only known donors, once each, with a score 0-100 and a reason. Sorted best first.
export function validateRanking(raw, allowedCodes) {
  const list = Array.isArray(raw) ? raw : raw?.ranking;
  if (!Array.isArray(list)) return [];
  const allowed = new Set(allowedCodes);
  const seen = new Set();
  const valid = [];
  for (const item of list) {
    const code = item?.donor;
    const reason = cleanText(item?.reason, 250);
    const score = typeof item?.score === "number" ? item.score : NaN;
    if (!allowed.has(code) || seen.has(code) || !reason || !(score >= 0 && score <= 100)) continue;
    seen.add(code);
    valid.push({ donor: code, score: Math.round(score * 100) / 100, reason });
  }
  return valid.sort((a, b) => b.score - a.score);
}
