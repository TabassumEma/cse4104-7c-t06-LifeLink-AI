import { matchDonors } from "../data/matchDonors";

// which donor groups a patient can receive (ABO and Rh).
// Final compatibility is always confirmed by hospital staff.
export const CAN_RECEIVE = {
  "A+": ["A+", "A-", "O+", "O-"],
  "A-": ["A-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
  "AB-": ["A-", "B-", "AB-", "O-"],
  "O+": ["O+", "O-"],
  "O-": ["O-"],
};

function buildReason(donor, recipient, exact, closest) {
  const parts = [];
  parts.push(exact ? `Exact ${recipient} match` : `${donor.bloodGroup} can be given to ${recipient} patients`);
  parts.push(closest ? "closest donor" : `${donor.distanceKm.toFixed(1)} km away`);
  if (donor.responseRate >= 0.75) parts.push("responds to most requests");
  else if (donor.responseRate >= 0.5) parts.push("responds to many requests");
  else parts.push(`eligible for ${donor.eligibleDays} days`);
  return parts.join(", ") + ".";
}

// PROTOTYPE: a simple scoring formula that acts like the AI ranking.
// The real version is a backend call to the Gemini API (POST /requests/:id/rank-donors).
// Rule-based filters (verified, available, not in cooldown, compatible, distance) always apply first.
export function rankDonors(bloodGroup, district, radiusKm) {
  // sample donors exist only around Khulna in this prototype
  if (district !== "Khulna") return [];

  const accepted = CAN_RECEIVE[bloodGroup] || [];
  const candidates = matchDonors.filter(
    (d) =>
      d.verified &&
      d.available &&
      d.eligibleDays >= 0 &&
      accepted.includes(d.bloodGroup) &&
      d.distanceKm <= radiusKm
  );
  if (candidates.length === 0) return [];

  const nearest = Math.min(...candidates.map((d) => d.distanceKm));

  return candidates
    .map((d) => {
      const exact = d.bloodGroup === bloodGroup;
      const raw =
        (exact ? 40 : 28) +
        Math.max(0, 30 - d.distanceKm * 2.2) +
        d.responseRate * 25 +
        (d.verified ? 5 : 0);
      return {
        ...d,
        exact,
        score: Math.max(1, Math.min(99, Math.round(raw))),
        reason: buildReason(d, bloodGroup, exact, d.distanceKm === nearest),
      };
    })
    .sort((a, b) => b.score - a.score);
}