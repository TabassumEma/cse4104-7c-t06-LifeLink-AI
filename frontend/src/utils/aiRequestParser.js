import { hospitals } from "../data/hospitals";
import { now } from "./clock";

const GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// value for <input type="datetime-local"> in local time: "2026-12-13T22:00"
export function toLocalInput(date) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

function guessNeededBy(lower) {
  const base = now();
  const hours = (n) => new Date(base.getTime() + n * 3600000);
  const at = (date, h) => {
    const d = new Date(date);
    d.setHours(h, 0, 0, 0);
    return d;
  };

  if (/(tonight|tonite|raat|রাত)/.test(lower)) {
    const t = at(base, 22);
    return t > base ? t : hours(2);
  }
  if (/(asap|immediately|right now|ekhoni|ekhuni|এখনই)/.test(lower)) return hours(2);
  if (/(tomorrow|\bkal\b|কাল)/.test(lower)) return at(hours(24), 10);
  if (/(today|ajke|\baj\b|আজ)/.test(lower)) return hours(3);
  return null;
}

// PROTOTYPE: a simple rule-based parser that acts like the AI.
// The real version is a backend call to the Gemini API (POST /ai/parse-request).
export function parseRequestText(text) {
  const lower = text.toLowerCase();
  const values = {};
  const found = [];
  const add = (key, value) => {
    values[key] = value;
    found.push(key);
  };

  // blood group: "B+", "O negative", "ab-"
  const g = text.match(/\b(AB|A|B|O)\s?(\+|-|−|positive|negative|pos|neg)(?![a-z])/i);
  if (g) {
    const sign = /^(\+|positive|pos)/i.test(g[2]) ? "+" : "-";
    const group = `${g[1].toUpperCase()}${sign}`;
    if (GROUPS.includes(group)) add("bloodGroup", group);
  }

  // units: "2 bags", "1 unit"
  const u = text.match(/(\d+)\s*(?:bags?|units?|bottles?|ব্যাগ)/i);
  if (u) add("units", Math.min(10, Math.max(1, Number(u[1]))));

  // hospital: longest matching name or short name wins
  const pairs = hospitals
    .flatMap((h) => [h.name.toLowerCase(), ...h.aliases].map((alias) => ({ alias, id: h.id })))
    .sort((a, b) => b.alias.length - a.alias.length);
  const hit = pairs.find((p) => lower.includes(p.alias));
  if (hit) add("hospitalId", hit.id);

  // urgency
  if (/(critical|emergency|urgent|immediately|asap|right now|ekhoni|ekhuni|tonight|tonite|raat|জরুরি|রাত)/.test(lower)) {
    add("urgency", "Critical");
  } else if (/(today|ajke|\baj\b|tomorrow|\bkal\b|soon|আজ|কাল)/.test(lower)) {
    add("urgency", "Urgent");
  }

  // needed by
  const when = guessNeededBy(lower);
  if (when) add("neededBy", toLocalInput(when));

  // patient name: "Patient: Abdul Malek", "rogi Sumi Akter"
  const n = text.match(
    /(?:patient|rogi|রোগী)(?:'s)?(?:\s+name)?\s*[:\-]?\s*([A-Za-z][A-Za-z.]+(?:\s+[A-Za-z][A-Za-z.]+){0,2})/i
  );
  if (n) {
    const name = n[1].replace(/\s+(needs?|is|at|in|has|for|lagbe|er|admitted|from)\b.*/i, "").trim();
    if (name.length >= 3) add("patientName", name);
  }

  // phone number
  const phone = text.replace(/[\s-]/g, "").match(/(?:\+?88)?(01[3-9]\d{8})/);
  if (phone) add("phone", phone[1]);

  // notes: ICU, ward, cabin, bed
  const note = text.match(/\b(ICU|CCU|NICU|ward\s*\d+|cabin\s*\d+|bed\s*\d+)[^.,\n]*/i);
  if (note) add("notes", note[0].trim());

  return { values, found };
}