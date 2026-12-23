import api from "./api.js";

export async function listNotifications(params = {}) {
  const res = await api.get("/notifications", { params });
  return res.data;
}

export async function markRead(id) {
  const res = await api.patch(`/notifications/${id}/read`);
  return res.data;
}

export async function markAllRead() {
  const res = await api.patch("/notifications/read-all");
  return res.data;
}
