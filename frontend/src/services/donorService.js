import api from "./api";

export async function getMyProfile() {
  const res = await api.get("/donors/me");
  return res.data;
}

export async function updateMyProfile(payload) {
  const res = await api.patch("/donors/me", payload);
  return res.data;
}

export async function updateAvailability(isAvailable) {
  const res = await api.patch("/donors/me/availability", {
    is_available: isAvailable,
  });
  return res.data;
}

export async function getMyDonations() {
  const res = await api.get("/donations/me");
  return res.data;
}

export async function getMatchingRequests() {
  const res = await api.get("/requests/matching");
  return res.data;
}

export async function respondToRequest(requestId, status) {
  const res = await api.post(`/requests/${requestId}/respond`, { status });
  return res.data;
}