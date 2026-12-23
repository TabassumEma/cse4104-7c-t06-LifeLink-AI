import { allRequesters as seed } from "../data/adminData";

const KEY = "lifelink_requesters";

export function getRequesters() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : seed;
  } catch (e) {
    console.error("Storage read failed", e);
    return seed;
  }
}

// status: "Verified", "Pending" or "Blocked"
export function setRequesterStatus(id, status) {
  const list = getRequesters().map((r) => (r.id === id ? { ...r, status } : r));
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (e) {
    console.error("Storage write failed", e);
  }
  return list;
}