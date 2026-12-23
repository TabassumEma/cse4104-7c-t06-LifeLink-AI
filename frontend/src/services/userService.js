import api from "./api.js";

export async function getProfile() {
  const res = await api.get("/users/profile");
  return res.data;
}

export async function updateProfile(payload) {
  const res = await api.put("/users/profile", payload);
  return res.data;
}

// Planned in System Design 7.3 / SRS FR-61 (backend endpoint may still be pending)
export async function deactivateAccount(password) {
  const res = await api.delete("/users/me", { data: { password } });
  return res;
}
