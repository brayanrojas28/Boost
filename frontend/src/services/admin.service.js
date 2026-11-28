import { api, toQuery } from "./api";

export const listAdminProfessionals = (status) => api.get(`/admin/professionals${toQuery({ status })}`);
export const verifyProfessional = (id) => api.post(`/admin/professionals/${id}/verify`, {});
export const rejectProfessional = (id, reason) => api.post(`/admin/professionals/${id}/reject`, { reason });
