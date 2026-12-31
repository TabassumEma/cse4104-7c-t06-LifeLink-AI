import api from "./api.js";

// Blood requests – /api/v1/requests

// Creating or re-matching waits for the Gemini ranking (up to 10 s before its fallback)
const AI_MATCH_TIMEOUT = { timeout: 30000 };

export async function createRequest(payload) {
  const res = await api.post("/requests", payload, AI_MATCH_TIMEOUT);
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
  const res = await api.post(`/requests/${id}/match`, undefined, AI_MATCH_TIMEOUT);
  return res;
}

export async function getResponses(id) {
  const res = await api.get(`/requests/${id}/responses`);
  return res.data;
}
