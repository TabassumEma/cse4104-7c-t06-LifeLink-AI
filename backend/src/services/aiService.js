import { aiConfig } from "../ai/config.js";
import { parseRequestText } from "../ai/parseRequest.js";
import { rankDonorsWithAI } from "../ai/rankDonors.js";
import * as AiLogs from "../models/aiLogModel.js";
import * as Hospitals from "../models/hospitalModel.js";
import { classifyAIError, withTimeout } from "../utils/aiHelpers.js";

// Runs one AI task and records it in ai_logs. Never throws:
// returns { data, error: null } or { data: null, error: { type, message } }.
async function runTask({ task, failStatus, userId, requestId }, work) {
  const startedAt = Date.now();
  let data = null;
  let error = null;
  let detail = null;
  try {
    // The Gemini client cancels its own call at timeoutMs; this is a safety net around the whole task
    data = await withTimeout(work(), aiConfig.timeoutMs + 1000);
  } catch (err) {
    error = classifyAIError(err);
    detail = `${error.type}: ${err.message}`.slice(0, 255);
    console.error(`[AI ${task}] ${detail}`);
  }
  const latency_ms = Date.now() - startedAt;
  await AiLogs.create({ request_id: requestId, user_id: userId, task, status: error ? failStatus : "success", latency_ms, error_message: detail })
    .catch((err) => console.error("[AI log]", err.message));
  return { data, error, latency_ms };
}

// Free text → validated form fields
export async function parseBloodRequestText(text, userId) {
  const hospitals = await Hospitals.list({ limit: 100, offset: 0 });
  return runTask({ task: "parse_request", failStatus: "failed", userId }, () => parseRequestText(text, { hospitals }));
}

// Shortlisted donors → the same donors with an AI score and reason, best first
export const rankCandidates = (request, candidates, userId) =>
  runTask({ task: "rank_donors", failStatus: "fallback", userId, requestId: request.request_id },
    () => rankDonorsWithAI(request, candidates));
