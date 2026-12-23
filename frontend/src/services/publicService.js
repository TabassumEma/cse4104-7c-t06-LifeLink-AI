import api from "./api.js";

export async function getPublicStats() {
  const res = await api.get("/public/stats");
  return res.data;
}

export async function getUnreadNotificationCount() {
  try {
    const res = await api.get("/notifications", { params: { unread_only: true, limit: 1 } });
    return res.data?.unread_count ?? 0;
  } catch {
    return 0;
  }
}
