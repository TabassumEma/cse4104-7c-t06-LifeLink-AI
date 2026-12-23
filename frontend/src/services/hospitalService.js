import api from "./api.js";

export async function listHospitals(params = {}) {
  const res = await api.get("/hospitals", { params: { limit: 100, ...params } });
  return res.data;
}

export async function createHospital(payload) {
  const res = await api.post("/hospitals", payload);
  return res;
}

export async function approveHospital(id) {
  const res = await api.patch(`/hospitals/${id}/approve`);
  return res.data;
}
