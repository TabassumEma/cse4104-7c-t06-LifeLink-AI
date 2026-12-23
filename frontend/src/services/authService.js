import api from "./api";

export async function login(credentials) {
  const res = await api.post("/auth/login", credentials);
  return res.data;
}

export async function registerDonor(payload) {
  const res = await api.post("/auth/register/donor", payload);
  return res.data;
}

export async function registerRequester(payload) {
  const res = await api.post("/auth/register/requester", payload);
  return res.data;
}

export async function getMe() {
  const res = await api.get("/auth/me");
  return res.data;
}

export async function logout() {
  const res = await api.post("/auth/logout");
  return res.data;
}