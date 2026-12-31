import api from "./api.js";

export async function listHospitals(params = { limit: 100 }) {
  const res = await api.get("/hospitals", { params });
  return res.data?.items || [];
}

export async function createHospital(payload) {
  const res = await api.post("/hospitals", payload);
  return res.data;
}
