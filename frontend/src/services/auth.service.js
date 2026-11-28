import { api } from "./api";

// Authentication and profile endpoints.

export const registerAccount = (data) => api.post("/auth/register", data, { auth: false });

export const login = (data) => api.post("/auth/login", data, { auth: false });

export const getMe = () => api.get("/users/me");

export const saveClientProfile = (formData) => api.upload("/register/client", formData);

export const saveProfessionalProfile = (formData) => api.upload("/register/professional", formData);

export const forgotPassword = (email) => api.post("/auth/forgot-password", { email }, { auth: false });

export const resetPassword = (token, password) => api.post("/auth/reset-password", { token, password }, { auth: false });
