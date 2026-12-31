import axios from "axios";

const TOKEN_KEY = "lifelink_token";
const USER_KEY = "lifelink_user";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuthStorage(token, user, remember = true) {
  clearAuthStorage();
  const store = remember ? localStorage : sessionStorage;
  if (token) store.setItem(TOKEN_KEY, token);
  if (user) store.setItem(USER_KEY, JSON.stringify(user));
}

export function updateStoredUser(user) {
  if (!user) return;
  if (localStorage.getItem(TOKEN_KEY)) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else if (sessionStorage.getItem(TOKEN_KEY)) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function clearAuthStorage() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

let onUnauthorizedHandler = null;
export function registerUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

export function normalizeApiError(error) {
  if (!error.response) {
    if (error.code === "ECONNABORTED" || /timeout/i.test(error.message || "")) {
      return {
        status: 408,
        code: "ECONNABORTED",
        message: "The request timed out. Please try again.",
        fieldErrors: {},
      };
    }
    return {
      status: 0,
      code: "NETWORK_ERROR",
      message: "Cannot reach the server. Make sure the backend API is running.",
      fieldErrors: {},
    };
  }

  const { status, data } = error.response;
  const errObj = data?.error || {};
  const details = Array.isArray(errObj.details) ? errObj.details : [];
  const fieldErrors = {};
  for (const item of details) {
    if (item?.field && !fieldErrors[item.field]) {
      fieldErrors[item.field] = item.message;
    }
  }

  return {
    status,
    code: errObj.code || "API_ERROR",
    message: errObj.message || data?.message || "Something went wrong. Please try again.",
    fieldErrors,
  };
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const normalized = normalizeApiError(error);
    const requestUrl = error.config?.url || "";
    const isAuthAttempt = requestUrl.includes("/auth/login") || requestUrl.includes("/auth/register");

    if (normalized.status === 401 && !isAuthAttempt && typeof onUnauthorizedHandler === "function") {
      onUnauthorizedHandler(normalized.message);
    }

    return Promise.reject(normalized);
  }
);

export default api;
