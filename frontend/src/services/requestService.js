import api from "./api.js";

export async function createBloodRequest(payload) {
  const res = await api.post("/requests", payload);
  return res.data;
}
