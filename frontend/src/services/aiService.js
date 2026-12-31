import api from "./api.js";
import { BLOOD_GROUPS } from "../utils/blood.js";

const AI_PARSE_TIMEOUT_MS = 6000; // SRS NFR-04: AI free-text parsing within 6 seconds
const VALID_URGENCIES = ["normal", "urgent", "critical"];

/**
 * Validates and normalizes the JSON returned by POST /api/v1/ai/parse-request.
 * Throws a structured error if the payload is empty or malformed.
 */
export function validateParsedRequestPayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw {
      status: 422,
      code: "INVALID_AI_RESPONSE",
      message: "AI returned an invalid response format. Please fill the form manually.",
      fieldErrors: {},
    };
  }

  const normalized = {
    patient_name: typeof raw.patient_name === "string" ? raw.patient_name.trim() : "",
    blood_group: BLOOD_GROUPS.includes(raw.blood_group) ? raw.blood_group : "",
    units:
      Number.isInteger(Number(raw.units)) && Number(raw.units) >= 1 && Number(raw.units) <= 10
        ? String(Number(raw.units))
        : "",
    hospital: typeof raw.hospital === "string" ? raw.hospital.trim() : "",
    urgency: VALID_URGENCIES.includes(String(raw.urgency || "").toLowerCase())
      ? String(raw.urgency).toLowerCase()
      : "",
    needed_by: typeof raw.needed_by === "string" ? raw.needed_by.trim() : "",
    contact_phone: typeof raw.contact_phone === "string" ? raw.contact_phone.trim() : "",
    notes: typeof raw.notes === "string" ? raw.notes.trim() : "",
    missing: Array.isArray(raw.missing) ? raw.missing.filter((m) => typeof m === "string") : [],
  };

  const hasAnyUsefulField = Boolean(
    normalized.patient_name ||
      normalized.blood_group ||
      normalized.units ||
      normalized.hospital ||
      normalized.urgency ||
      normalized.needed_by ||
      normalized.contact_phone
  );

  if (!hasAnyUsefulField) {
    throw {
      status: 422,
      code: "EMPTY_AI_RESPONSE",
      message: "AI could not extract any request details from that text. Please fill the form manually.",
      fieldErrors: {},
    };
  }

  return normalized;
}

/**
 * Sends free-text (Bangla / Banglish / English) to POST /api/v1/ai/parse-request.
 * Follows the documented System Design §7.10 contract: { text } -> { blood_group, units, hospital, urgency, needed_by, contact_phone, missing[] }.
 */
export async function parseBloodRequestText(text) {
  const startedAt = performance.now();
  try {
    const res = await api.post(
      "/ai/parse-request",
      { text },
      { timeout: AI_PARSE_TIMEOUT_MS }
    );
    const parsed = validateParsedRequestPayload(res?.data);
    const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);
    return { parsed, elapsedSec };
  } catch (err) {
    if (err.code === "ECONNABORTED" || /timeout/i.test(err.message || "")) {
      throw {
        status: 408,
        code: "AI_TIMEOUT",
        message: "AI parsing timed out after 6 seconds. Please fill the form manually.",
        fieldErrors: {},
      };
    }
    if (err.status === 404) {
      throw {
        status: 404,
        code: "AI_ENDPOINT_UNAVAILABLE",
        message: "Backend AI parsing endpoint (/ai/parse-request) is not available yet. You can fill and submit the form manually.",
        fieldErrors: {},
      };
    }
    if (err.status === 429) {
      throw {
        status: 429,
        code: "AI_RATE_LIMIT",
        message: "AI request limit reached. Please wait a bit or fill the form manually.",
        fieldErrors: {},
      };
    }
    throw err;
  }
}
