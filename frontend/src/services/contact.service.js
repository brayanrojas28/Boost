import { api } from "./api";

export const sendMessage = (payload) => api.post("/contact", payload);
export const listMessages = () => api.get("/messages");
export const markMessageRead = (id) => api.patch(`/messages/${id}/read`, {});
