import api from "./api.js";

export async function login(payload) {
  const res = await api.post("/auth/login", payload);
  return res.data;
}

export async function register(payload) {
  const res = await api.post("/auth/register", payload);
  return res.data;
}

export async function logout() {
  try {
    await api.post("/auth/logout");
  } catch {
    // Always clear client session even if server token is already expired
  }
}

export async function getMe() {
  const res = await api.get("/auth/me");
  return res.data;
}

export async function forgotPassword(email) {
  const res = await api.post("/auth/forgot-password", { email });
  return res;
}

export async function resetPassword(token, new_password) {
  const res = await api.post("/auth/reset-password", { token, new_password });
  return res;
}

export async function changePassword(current_password, new_password) {
  const res = await api.put("/auth/change-password", { current_password, new_password });
  return res.data;
}
