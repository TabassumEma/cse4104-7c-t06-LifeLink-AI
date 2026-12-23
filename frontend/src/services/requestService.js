import api from "./api.js";

// Blood requests – /api/v1/requests
export async function createRequest(payload) {
  const res = await api.post("/requests", payload);
  return res.data;
}

export async function listRequests(params = {}) {
  const res = await api.get("/requests", { params });
  return res.data;
}

export async function listMyRequests(params = {}) {
  const res = await api.get("/requests/mine", { params });
  return res.data;
}

export async function getRequest(id) {
  const res = await api.get(`/requests/${id}`);
  return res.data;
}

export async function updateRequest(id, payload) {
  const res = await api.put(`/requests/${id}`, payload);
  return res.data;
}

export async function cancelRequest(id) {
  const res = await api.patch(`/requests/${id}/cancel`);
  return res.data;
}

export async function getMatches(id) {
  const res = await api.get(`/requests/${id}/matches`);
  return res.data;
}

export async function rematch(id) {
  const res = await api.post(`/requests/${id}/match`);
  return res;
}

export async function getResponses(id) {
  const res = await api.get(`/requests/${id}/responses`);
  return res.data;
}
