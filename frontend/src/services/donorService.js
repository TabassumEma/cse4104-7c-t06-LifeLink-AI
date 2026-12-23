import api from "./api.js";

export async function getDonorProfile() {
  const res = await api.get("/donors/me");
  return res.data;
}

export async function updateDonorProfile(payload) {
  const res = await api.put("/donors/me", payload);
  return res.data;
}

export async function setAvailability(is_available) {
  const res = await api.patch("/donors/me/availability", { is_available });
  return res.data;
}

export async function getMatchedRequests() {
  const res = await api.get("/donors/me/requests");
  return res.data;
}

export async function getMyResponses() {
  const res = await api.get("/donors/me/responses");
  return res.data;
}

// Uses dedicated /donors/me/donations if implemented, else falls back to completed responses
export async function getDonationHistory() {
  try {
    const res = await api.get("/donors/me/donations");
    return res.data;
  } catch (err) {
    if (err.status === 404) {
      const responses = await getMyResponses();
      return (responses || []).filter((r) => r.status === "donated");
    }
    throw err;
  }
}

export async function respondToRequest(requestId) {
  const res = await api.post(`/requests/${requestId}/respond`);
  return res.data;
}

export async function cancelResponse(requestId, reason) {
  const res = await api.patch(`/requests/${requestId}/respond/cancel`, { reason });
  return res.data;
}
