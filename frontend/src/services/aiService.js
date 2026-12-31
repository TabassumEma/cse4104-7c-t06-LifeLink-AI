import api from "./api.js";

// Longer than the backend's own AI limit (10 s), so its fallback answer always arrives first
const AI_PARSE_TIMEOUT_MS = 20000;

/**
 * Sends free text (Bangla / Banglish / English) to POST /ai/parse-request.
 * The backend has already validated the values: a field is null when it was not found.
 * Throws { message } when AI could not help, so the requester can fill the form by hand.
 */
export async function parseBloodRequestText(text) {
  const startedAt = performance.now();
  let res;
  try {
    res = await api.post("/ai/parse-request", { text }, { timeout: AI_PARSE_TIMEOUT_MS });
  } catch (err) {
    if (err.code === "ECONNABORTED") {
      throw { ...err, message: "AI সার্ভিস রেসপন্স করতে বেশি সময় নিয়েছে। অনুগ্রহ করে নিজে ফর্ম পূরণ করুন।" };
    }
    throw err;
  }
  if (res?.match_method !== "ai" || !res.data) {
    throw { code: res?.error_type || "AI_ERROR", message: res?.message || "AI এখন পাওয়া যাচ্ছে না। অনুগ্রহ করে নিজে ফর্ম পূরণ করুন।" };
  }
  return { parsed: res.data, elapsedSec: ((performance.now() - startedAt) / 1000).toFixed(1) };
}
