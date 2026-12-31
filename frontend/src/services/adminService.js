import api from "./api.js";

export async function getStats() {
  const res = await api.get("/admin/stats");
  return res.data;
}

export async function listUsers(params = {}) {
  const res = await api.get("/admin/users", { params });
  return res.data;
}

export async function userAction(id, action, reason) {
  const res = await api.patch(`/admin/users/${id}/status`, { action, reason: reason || undefined });
  return res;
}

export async function removeRequest(id, reason) {
  const res = await api.patch(`/admin/requests/${id}/remove`, { reason });
  return res;
}

export async function getAiLogs() {
  const res = await api.get("/admin/ai-logs");
  return res.data;
}

export async function getActionLog() {
  const res = await api.get("/admin/actions");
  return res.data;
}
