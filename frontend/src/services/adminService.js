import api from "./api";

export async function getAllDonors() {
  const res = await api.get("/donors");
  return res.data;
}

export async function getAllRequests() {
  const res = await api.get("/requests");
  return res.data;
}

export async function getHospitals() {
  const res = await api.get("/hospitals");
  return res.data;
}

export async function addHospital(payload) {
  const res = await api.post("/hospitals", payload);
  return res.data;
}

export async function approveHospital(id) {
  const res = await api.patch(`/hospitals/${id}/approve`);
  return res.data;
}

export async function getAuditLogs() {
  const res = await api.get("/audit-logs");
  return res.data;
}