import { GoogleGenerativeAI } from "@google/generative-ai";
import { withTimeout, classifyAIError } from "../utils/aiHelpers.js";

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || 10000);

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenerativeAI(apiKey);
}

/**
 * আগের rule-based scoring/ranking (fallback হিসেবেও ব্যবহৃত হয়)
 */
export function ruleBasedRankCandidates(requestData = {}, candidates = []) {
  const requiredBloodGroup = (requestData.blood_group || "").trim().toUpperCase();
  const requiredCity = (requestData.city || requestData.location || "").trim().toLowerCase();

  return [...candidates]
    .map((candidate) => {
      let score = 0;
      const reasons = [];

      const candGroup = (candidate.blood_group || "").trim().toUpperCase();
      if (requiredBloodGroup && candGroup === requiredBloodGroup) {
        score += 50;
        reasons.push("Blood group match");
      }

      const candCity = (candidate.city || candidate.location || "").trim().toLowerCase();
      if (requiredCity && candCity && candCity.includes(requiredCity)) {
        score += 25;
        reasons.push("Location match");
      }

      if (candidate.is_available !== false) {
        score += 15;
        reasons.push("Available");
      }

      const donations = Number(candidate.donation_count || 0);
      score += Math.min(donations * 2, 10);

      return {
        ...candidate,
        match_score: score,
        match_reason: reasons.join(", ") || "Rule-based baseline",
      };
    })
    .sort((a, b) => b.match_score - a.match_score);
}

function extractJsonArray(text = "") {
  const cleaned = text.replace(/```json|```/gi, "").trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) return null;
  return JSON.parse(match[0]);
}

/**
 * Gemini ranking; ব্যর্থ হলে rule-based ranking-এ fallback করে।
 */
export async function rankCandidates(requestData = {}, candidates = []) {
  const startTime = Date.now();

  if (!Array.isArray(candidates) || candidates.length === 0) {
    return {
      match_method: "fallback",
      ai_ranked: false,
      latency_ms: Date.now() - startTime,
      candidates: [],
      reason: "No candidates provided",
    };
  }

  const fallbackRanked = ruleBasedRankCandidates(requestData, candidates);
  const genAI = getGeminiClient();

  if (!genAI) {
    return {
      match_method: "fallback",
      ai_ranked: false,
      latency_ms: Date.now() - startTime,
      candidates: fallbackRanked,
      reason: "GEMINI_API_KEY missing",
    };
  }

  try {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });

    const compactCandidates = candidates.map((c, index) => ({
      id: c.id ?? index,
      blood_group: c.blood_group ?? null,
      city: c.city ?? c.location ?? null,
      is_available: c.is_available ?? true,
      donation_count: c.donation_count ?? 0,
      last_donation_days_ago: c.last_donation_days_ago ?? null,
    }));

    const prompt = [
      "You are ranking blood/emergency donors for LifeLink AI.",
      "Return ONLY a valid JSON array of objects with keys: id, score (0-100), reason.",
      `Request: ${JSON.stringify(requestData)}`,
      `Candidates: ${JSON.stringify(compactCandidates)}`,
    ].join("\n");

    const result = await withTimeout(
      model.generateContent(prompt),
      AI_TIMEOUT_MS,
      "Gemini ranking timeout"
    );

    const responseText = result?.response?.text?.() || "";
    const parsed = extractJsonArray(responseText);

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error("Invalid AI ranking response");
    }

    const scoreMap = new Map();
    for (const item of parsed) {
      if (item && item.id !== undefined) {
        scoreMap.set(String(item.id), {
          score: Number(item.score) || 0,
          reason: String(item.reason || "AI ranked"),
        });
      }
    }

    const ranked = candidates
      .map((candidate, index) => {
        const key = String(candidate.id ?? index);
        const aiInfo = scoreMap.get(key);
        const fallbackItem = fallbackRanked.find(
          (f) => String(f.id ?? candidates.indexOf(f)) === key
        );

        return {
          ...candidate,
          match_score: aiInfo ? aiInfo.score : (fallbackItem?.match_score ?? 0),
          match_reason: aiInfo ? aiInfo.reason : (fallbackItem?.match_reason ?? "Fallback"),
        };
      })
      .sort((a, b) => b.match_score - a.match_score);

    return {
      match_method: "ai",
      ai_ranked: true,
      latency_ms: Date.now() - startTime,
      candidates: ranked,
    };
  } catch (error) {
    const errorInfo = classifyAIError(error);
    return {
      match_method: "fallback",
      ai_ranked: false,
      error_type: errorInfo.type,
      retryable:
        errorInfo.type === "TIMEOUT" ||
        errorInfo.type === "RATE_LIMIT" ||
        errorInfo.type === "NETWORK_ERROR",
      latency_ms: Date.now() - startTime,
      candidates: fallbackRanked,
      reason: errorInfo.message || error?.message || "AI ranking failed",
    };
  }
}