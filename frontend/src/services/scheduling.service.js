import { api, toQuery } from "./api";

export const listDays = (professional) => api.get(`/availability/days${toQuery({ professional })}`);
export const listSlots = (professional, date) => api.get(`/availability${toQuery({ professional, date })}`);
export const createSlots = (payload) => api.post("/availability", payload);
export const setSlotStatus = (id, status) => api.patch(`/availability/${id}`, { status });
export const removeSlot = (id) => api.delete(`/availability/${id}`);

export const bookSession = (payload) => api.post("/sessions", payload);
export const listMySessions = (status) => api.get(`/sessions/me${toQuery({ status })}`);
export const rescheduleSession = (id, idAvailability) => api.post(`/sessions/${id}/reschedule`, { idAvailability });
export const cancelSession = (id) => api.post(`/sessions/${id}/cancel`, {});
export const completeSession = (id) => api.post(`/sessions/${id}/complete`, {});

export const listActivityLog = (params = {}) => api.get(`/activity-log${toQuery(params)}`);
