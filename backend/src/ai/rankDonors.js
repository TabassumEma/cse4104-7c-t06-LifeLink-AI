import { AIError, generateJson } from "./geminiClient.js";
import { validateRanking } from "./outputValidation.js";
import { loadPrompt } from "./promptLoader.js";

export const RANK_SCHEMA = {
  type: "object",
  properties: {
    ranking: {
      type: "array",
      items: {
        type: "object",
        properties: { donor: { type: "string" }, score: { type: "number" }, reason: { type: "string" } },
        required: ["donor", "score", "reason"],
      },
    },
  },
  required: ["ranking"],
};

// Ranks a shortlist that already passed the rule-based filter.
// Privacy: only anonymous codes (D1, D2 …) and matching data are sent. No names, phones, addresses or coordinates.
export async function rankDonorsWithAI(request, candidates, { now = new Date(), version } = {}) {
  const byCode = new Map(candidates.map((c, i) => [`D${i + 1}`, c]));
  const donors = [...byCode].map(([donor, c]) => ({
    donor,
    blood_group: c.blood_group,
    exact_match: c.blood_group === request.blood_group,
    distance_km: c.distance_km ?? null,
    response_rate: Number(c.response_rate) || 0,
    total_donations: c.total_donations || 0,
  }));
  const hours = (new Date(request.needed_by) - now) / 3600e3;
  const prompt = loadPrompt("rank-donors", {
    request: JSON.stringify({
      blood_group: request.blood_group,
      units_needed: request.units_needed,
      urgency: request.urgency,
      hours_left: Number.isFinite(hours) ? Math.max(0, Math.round(hours)) : null,
    }),
    donors: JSON.stringify(donors),
  }, version);

  const raw = await generateJson({ ...prompt, schema: RANK_SCHEMA });
  const ranking = validateRanking(raw, byCode.keys());
  if (!ranking.length) throw new AIError("INVALID_RESPONSE", "Gemini ranking had no valid donors");
  return ranking.map(({ donor, score, reason }) => ({ ...byCode.get(donor), score, reason }));
}
