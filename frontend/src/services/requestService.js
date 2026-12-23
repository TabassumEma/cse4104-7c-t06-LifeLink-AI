import api from "./api";

export async function createRequest(payload) {
  const res = await api.post("/requests", payload);
  return res.data;
}

export async function getRequestById(id) {
  const res = await api.get(`/requests/${id}`);
  return res.data;
}

export async function trackRequest(trackingCode) {
  const res = await api.get(`/requests/track/${trackingCode}`);
  return res.data;
}

export async function getMyRequests() {
  const res = await api.get("/requests/me");
  return res.data;
}

export async function cancelRequest(id) {
  const res = await api.patch(`/requests/${id}/cancel`);
  return res.data;
}