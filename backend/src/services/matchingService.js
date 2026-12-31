import { withTransaction } from "../config/db.js";
import * as Donors from "../models/donorModel.js";
import * as Requests from "../models/requestModel.js";
import * as Notifications from "../models/notificationModel.js";
import { rankCandidates } from "./aiService.js";
import { compatibleDonorGroups, distanceKm } from "../utils/blood.js";

const MAX_MATCHES = 20;

// Rule-based donor ranking (the non-AI fallback from the Week 04 AI workflow).
// It also picks the shortlist that Gemini ranks.
// Score out of 100:
//   distance        up to 50  (0 km = 50, 50+ km = 0; unknown location = 15)
//   exact group     15        (same group preferred over a compatible one, saves O-)
//   response rate   up to 20
//   experience      up to 15  (3 points per past donation, max 5)
export function scoreCandidate(candidate, request) {
  const distance = distanceKm(
    candidate.latitude, candidate.longitude, request.hospital_latitude, request.hospital_longitude
  );
  const distancePts = distance === null ? 15 : Math.max(0, 50 - distance);
  const exactPts = candidate.blood_group === request.blood_group ? 15 : 0;
  const responsePts = (Number(candidate.response_rate) || 0) * 0.2;
  const experiencePts = Math.min(candidate.total_donations || 0, 5) * 3;
  const score = Math.round((distancePts + exactPts + responsePts + experiencePts) * 100) / 100;

  const reasons = [];
  reasons.push(distance === null ? "location not set" : `${distance} km from hospital`);
  reasons.push(exactPts ? `exact ${candidate.blood_group} match` : `${candidate.blood_group} is compatible`);
  if (candidate.total_donations) reasons.push(`${candidate.total_donations} past donation(s)`);
  if (candidate.response_rate) reasons.push(`${candidate.response_rate}% response rate`);

  return { distance_km: distance, score: Math.min(score, 100), reason: reasons.join(", ") };
}

// Combines the AI answer with the rule-based shortlist. If AI failed, the shortlist is used as it is.
// Donors that the AI left out are kept at the end, never above a donor the AI ranked.
export function mergeRanking(shortlist, aiRanked) {
  const ai = aiRanked ?? [];
  const rankedIds = new Set(ai.map((c) => c.donor_id));
  const lowest = ai.length ? ai[ai.length - 1].score : 100;
  return [
    ...ai.map((c) => ({ ...c, match_method: "ai" })),
    ...shortlist.filter((c) => !rankedIds.has(c.donor_id))
      .map((c) => ({ ...c, score: Math.min(c.score, lowest), match_method: "fallback" })),
  ].map((c, i) => ({ ...c, rank: i + 1 }));
}

export async function matchDonors(request, userId = request.requester_id) {
  const candidates = await Donors.findEligibleCandidates({
    groups: compatibleDonorGroups(request.blood_group),
    excludeUserId: request.requester_id,
  });

  const shortlist = candidates
    .map((c) => ({ ...c, ...scoreCandidate(c, request) }))
    .sort((a, b) => b.score - a.score || (a.distance_km ?? 1e9) - (b.distance_km ?? 1e9))
    .slice(0, MAX_MATCHES);

  const ai = shortlist.length ? await rankCandidates(request, shortlist, userId) : null;
  const ranked = mergeRanking(shortlist, ai?.data);

  await withTransaction(async (client) => {
    const saved = await Requests.saveMatches(client, request.request_id, ranked);
    const fresh = saved.filter((m) => m.is_new);
    await Notifications.createMany(client, fresh.map((m) => ({
      user_id: m.user_id,
      request_id: request.request_id,
      type: "new_match",
      title: `${request.urgency === "critical" ? "CRITICAL: " : ""}${request.blood_group} blood needed`,
      message: `${request.patient_name} needs ${request.units_needed} unit(s) of ${request.blood_group} at ${request.hospital_name}. Can you help?`,
    })));
    await Requests.markMatchesNotified(client, fresh.map((m) => m.match_id));
  });

  return Requests.listMatches(request.request_id);
}
