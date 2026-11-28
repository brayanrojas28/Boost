import { api, toQuery } from "./api";

export const listProfessionals = (filters = {}) => api.get(`/professionals${toQuery(filters)}`, { auth: false });
export const getProfessional = (id) => api.get(`/professionals/${id}`);
