// Single HTTP client for the BOOST API.
// Base URL comes from REACT_APP_API_URL; when empty, the same origin is used
// (e.g. behind the nginx reverse proxy of docker compose).

export const API_URL = (process.env.REACT_APP_API_URL || "").replace(/\/$/, "");

const TOKEN_KEY = "boost.token";

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler = null;
// Registered by AuthContext: called when the API answers 401 to an authenticated request.
export const onUnauthorized = (handler) => {
  unauthorizedHandler = handler;
};

const NETWORK_ERROR = "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";

export async function request(path, { method = "GET", body, formData, auth = true, signal } = {}) {
  const headers = {};
  const token = tokenStorage.get();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api${path}`, { method, headers, body: payload, signal });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(NETWORK_ERROR, 0);
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token && unauthorizedHandler) unauthorizedHandler();
    const message = (data && data.error) || "Ocurrió un error inesperado. Inténtalo de nuevo.";
    throw new ApiError(message, response.status);
  }
  return data;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) => request(path, { ...options, method: "POST", body }),
  put: (path, body, options) => request(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) => request(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
  upload: (path, formData, options) => request(path, { ...options, method: "POST", formData }),
};

// Public URL of an uploaded image.
export const uploadUrl = (filename) => (filename ? `${API_URL}/uploads/${encodeURIComponent(filename)}` : null);

// Builds a query string skipping empty values.
export const toQuery = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const query = search.toString();
  return query ? `?${query}` : "";
};
