import { now } from "./clock";

const KEY = "lifelink_audit_log";

export function getAuditLog() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error("Storage read failed", e);
    return [];
  }
}

// every admin action is saved with who did it, on what, and why
export function addAuditLog({ action, target, reason, by }) {
  const entry = {
    id: Date.now(),
    action,
    target,
    reason,
    by,
    createdAt: now().toISOString(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify([entry, ...getAuditLog()].slice(0, 200)));
  } catch (e) {
    console.error("Storage write failed", e);
  }
}