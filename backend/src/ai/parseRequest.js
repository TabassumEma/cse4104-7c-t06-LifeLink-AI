import { BLOOD_GROUPS } from "../utils/blood.js";
import { AIError, generateJson } from "./geminiClient.js";
import { validateParsedRequest } from "./outputValidation.js";
import { loadPrompt } from "./promptLoader.js";

const nullable = (type, extra = {}) => ({ type: [type, "null"], ...extra });

export const PARSE_SCHEMA = {
  type: "object",
  properties: {
    patient_name: nullable("string"),
    blood_group: { anyOf: [{ type: "string", enum: BLOOD_GROUPS }, { type: "null" }] },
    units: nullable("integer"),
    hospital_id: nullable("integer"),
    hospital: nullable("string"),
    urgency: { anyOf: [{ type: "string", enum: ["normal", "urgent", "critical"] }, { type: "null" }] },
    needed_by: nullable("string"),
    contact_phone: nullable("string"),
    notes: nullable("string"),
  },
  required: ["patient_name", "blood_group", "units", "hospital_id", "hospital", "urgency", "needed_by", "contact_phone", "notes"],
};

// "2026-12-31 14:05, Thursday" in Bangladesh time
export function bangladeshTime(now) {
  const bd = new Date(now.getTime() + 6 * 3600e3);
  const day = bd.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return `${bd.toISOString().slice(0, 16).replace("T", " ")}, ${day}`;
}

// Free text (Bangla / Banglish / English) → validated form fields
export async function parseRequestText(text, { hospitals = [], now = new Date(), version } = {}) {
  const prompt = loadPrompt("parse-request", {
    current_time: bangladeshTime(now),
    hospitals: hospitals.map((h) => `${h.hospital_id} | ${h.name} | ${h.district}`).join("\n") || "(none)",
    message: text.replace(/<\/?message>/gi, " "), // the text cannot close its own tag
  }, version);
  const raw = await generateJson({ ...prompt, schema: PARSE_SCHEMA });
  const data = validateParsedRequest(raw, { hospitals, now });
  if (!data) throw new AIError("NOTHING_FOUND", "No blood request details found in the text");
  return data;
}
