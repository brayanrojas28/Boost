import { api, toQuery } from "./api";

export const listResources = (filters = {}) => api.get(`/resources${toQuery(filters)}`, { auth: false });
export const getResource = (id) => api.get(`/resources/${id}`);
export const listMyResources = () => api.get("/resources/mine");
export const listAcquiredResources = () => api.get("/resources/acquired");
export const createResource = (payload) => api.post("/resources", payload);
export const updateResource = (id, payload) => api.put(`/resources/${id}`, payload);
export const deleteResource = (id) => api.delete(`/resources/${id}`);
export const acquireResource = (id) => api.post(`/resources/${id}/acquire`, {});
export const checkout = (idResource) => api.post("/payments/checkout", { idResource });
export const listMyPayments = () => api.get("/payments/me");
