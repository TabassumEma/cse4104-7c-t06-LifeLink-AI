import { now } from "./clock";

const KEY = "lifelink_my_requests";
const DRAFT_KEY = "lifelink_request_draft";

// Prototype data for the demo requester (same examples as the Week 05 design)
const seed = [
  {
    id: 2041, patientName: "Abdul Malek", bloodGroup: "B+",
    hospital: "Khulna Medical College Hospital", urgency: "Critical",
    needed: 2, committed: 1, notified: 10, status: "In Progress",
    createdAt: "2026-12-10T10:00:00.000Z",
  },
  {
    id: 2033, patientName: "Salma Khatun", bloodGroup: "O-",
    hospital: "Gazi Medical College Hospital", urgency: "Urgent",
    needed: 1, committed: 1, notified: 6, status: "Fulfilled",
    createdAt: "2026-12-06T08:30:00.000Z",
  },
  {
    id: 1987, patientName: "Mahin Rahman", bloodGroup: "A+",
    hospital: "Khulna City Medical College Hospital", urgency: "Normal",
    needed: 3, committed: 0, notified: 8, status: "Open",
    createdAt: "2026-11-28T16:45:00.000Z",
  },
  {
    id: 1950, patientName: "Rafiq Ahmed", bloodGroup: "B+",
    hospital: "Shaheed Sheikh Abu Naser Specialized Hospital", urgency: "Normal",
    needed: 1, committed: 1, notified: 5, status: "Closed",
    createdAt: "2026-11-20T12:00:00.000Z",
  },
  {
    id: 1902, patientName: "Jui Akter", bloodGroup: "A+",
    hospital: "Khulna Medical College Hospital", urgency: "Normal",
    needed: 2, committed: 2, notified: 7, status: "Fulfilled",
    createdAt: "2026-11-10T09:15:00.000Z",
  },
];

function read(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (e) {
    console.error("Storage read failed", e);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Storage write failed", e);
  }
}

export function getMyRequests() {
  return [...read(KEY, seed)].sort((a, b) => b.id - a.id);
}

export function addMyRequest(data) {
  const list = read(KEY, seed);
  const id = Math.max(2041, ...list.map((r) => r.id)) + 1;
  const request = {
    id,
    ...data,
    committed: 0,
    notified: 0,
    status: "Open",
    createdAt: now().toISOString(),
  };
  write(KEY, [request, ...list]);
  return request;
}

// ---- draft of the "New Blood Request" form ----
export function getDraft() {
  return read(DRAFT_KEY, null);
}

export function saveDraft(form) {
  write(DRAFT_KEY, form);
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (e) {
    console.error("Storage remove failed", e);
  }
}
export function getMyRequestById(id) {
  return read(KEY, seed).find((r) => r.id === Number(id)) || null;
}

export function updateMyRequest(id, changes) {
  const list = read(KEY, seed).map((r) =>
    r.id === Number(id) ? { ...r, ...changes } : r
  );
  write(KEY, list);
  return list.find((r) => r.id === Number(id));
}