import { hospitals } from "../data/hospitals";
import { now } from "./clock";
import { CAN_RECEIVE } from "./donorRanking";
import { getMyRequests, getMyRequestById, updateMyRequest } from "./myRequestStore";
import { addRequesterNotification } from "./requesterNotificationStore";

const COMMITS_KEY = "lifelink_donor_commits";

// Prototype: distance from a donor living in the same district to each hospital.
// In the real system the backend calculates this from locations.
const distanceByHospital = {
  "Khulna Medical College Hospital": 3.2,
  "Khulna City Medical College Hospital": 4.8,
  "Shaheed Sheikh Abu Naser Specialized Hospital": 6.4,
  "Gazi Medical College Hospital": 7.5,
  "Dhaka Medical College Hospital": 5.0,
  "Jashore General Hospital": 8.0,
  "Bagerhat Sadar Hospital": 6.0,
  "Satkhira Sadar Hospital": 7.0,
};

const urgencyOrder = { Critical: 0, Urgent: 1, Normal: 2 };

export function districtOf(request) {
  return request.district || hospitals.find((h) => h.name === request.hospital)?.district || "";
}

export function distanceTo(request) {
  return distanceByHospital[request.hospital] ?? 9.5;
}

export function minutesTo(km) {
  return Math.max(3, Math.round(km * 3.7));
}

export function postedAgo(iso) {
  const minutes = Math.floor((now() - new Date(iso)) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

export function describeTime(value) {
  if (!value) return "As soon as possible";
  const d = new Date(value);
  const base = now();
  const tomorrow = new Date(base.getTime() + 86400000);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === base.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
}

// ---- the requests this donor has committed to ----
export function getCommits() {
  try {
    const saved = localStorage.getItem(COMMITS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error("Storage read failed", e);
    return [];
  }
}

function saveCommits(list) {
  try {
    localStorage.setItem(COMMITS_KEY, JSON.stringify(list));
  } catch (e) {
    console.error("Storage write failed", e);
  }
}

// ---- matching (blood group + location; the donor's cooldown is checked on the page) ----
export function isMatch(request, profile) {
  const accepted = CAN_RECEIVE[request.bloodGroup] || [];
  return (
    accepted.includes(profile.bloodGroup) &&
    districtOf(request).toLowerCase() === profile.location.trim().toLowerCase()
  );
}

export function describeMatch(request, donorGroup) {
  const exact = request.bloodGroup === donorGroup;
  const km = distanceTo(request);
  const first = exact
    ? `Exact ${donorGroup} match`
    : `${donorGroup} can be given to ${request.bloodGroup} patients`;
  return { exact, reason: `${first}, ${km.toFixed(1)} km away and you are available to donate.` };
}

export function getMatchingRequests(profile) {
  const commits = getCommits();
  return getMyRequests()
    .filter((r) => {
      const going = commits.includes(r.id);
      if (r.status === "Closed") return going; // cancelled requests only matter to those who had committed
      return isMatch(r, profile) || going;
    })
    .map((r) => ({
      request: r,
      going: commits.includes(r.id),
      distanceKm: distanceTo(r),
      ...describeMatch(r, profile.bloodGroup),
    }))
    .sort((a, b) => {
      const doneA = a.request.status === "Fulfilled" || a.request.status === "Closed" ? 1 : 0;
      const doneB = b.request.status === "Fulfilled" || b.request.status === "Closed" ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      const u = urgencyOrder[a.request.urgency] - urgencyOrder[b.request.urgency];
      return u !== 0 ? u : b.request.id - a.request.id;
    });
}

// ---- "I'm Going" (project PDF 4.5) ----
// TODO: backend তৈরি হলে এখানে axios দিয়ে POST /requests/:id/commit call হবে (transaction)
export function commitToRequest(id) {
  const request = getMyRequestById(id);
  if (!request) return { ok: false, error: "This request no longer exists." };
  if (getCommits().includes(request.id))
    return { ok: false, error: "You have already committed to this request." };
  if (request.status === "Fulfilled" || request.status === "Closed" || request.committed >= request.needed)
    return { ok: false, error: "This request is no longer needed." };

  const committed = request.committed + 1;
  const fulfilled = committed >= request.needed;
  // enough donors committed -> the request closes automatically
  updateMyRequest(request.id, {
    committed,
    status: fulfilled ? "Fulfilled" : "In Progress",
  });
  saveCommits([...getCommits(), request.id]);

  // tell the requester (project PDF 4.6)
  addRequesterNotification({
    type: "donor_going",
    title: `A donor is going to request #${request.id}`,
    message: `${committed} of ${request.needed} donors have committed.`,
    link: `/requester/requests/${request.id}`,
  });
  if (fulfilled) {
    addRequesterNotification({
      type: "request_fulfilled",
      title: `Request #${request.id} is fulfilled`,
      message: "Enough donors have committed. The request is complete.",
      link: `/requester/requests/${request.id}`,
    });
  }
  return { ok: true, fulfilled };
}

// a committed donor cancels -> the request opens again
export function cancelCommitment(id) {
  const request = getMyRequestById(id);
  if (!request || !getCommits().includes(request.id)) return { ok: false };
  const committed = Math.max(0, request.committed - 1);
  const status =
    request.status === "Closed" ? "Closed" : committed === 0 ? "Open" : "In Progress";
  updateMyRequest(request.id, { committed, status });
  saveCommits(getCommits().filter((c) => c !== request.id));

  addRequesterNotification({
    type: "donor_cancelled",
    title: `A donor cancelled on request #${request.id}`,
    message: "Your request is open for other donors again.",
    link: `/requester/requests/${request.id}`,
  });
  return { ok: true };
}