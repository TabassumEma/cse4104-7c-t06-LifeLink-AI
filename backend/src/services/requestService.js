import api from "./api";

export const createBloodRequest = (data) => api.post("/requests", data);
export const getAllRequests = (params) => api.get("/requests", { params });
export const getMyRequests = () => api.get("/requests/mine");
export const getRequestById = (id) => api.get(`/requests/${id}`);
export const updateBloodRequest = (id, data) => api.put(`/requests/${id}`, data);
export const cancelBloodRequest = (id) => api.patch(`/requests/${id}/cancel`);
export const getMatchedDonors = (id) => api.get(`/requests/${id}/matches`);
export const getPublicStats = () => api.get("/public/stats");
export const getAdminStats = () => api.get("/admin/stats");