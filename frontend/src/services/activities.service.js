import { api, toQuery } from "./api";

export const listMyActivities = (status) => api.get(`/activities/me${toQuery({ status })}`);
export const listMyClients = () => api.get("/activities/clients");
export const createActivity = (payload) => api.post("/activities", payload);
export const updateActivity = (id, payload) => api.patch(`/activities/${id}`, payload);
export const changeActivityStatus = (id, status) => api.patch(`/activities/${id}/status`, { status });
export const deleteActivity = (id) => api.delete(`/activities/${id}`);
