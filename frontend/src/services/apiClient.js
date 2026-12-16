import axios from 'axios';

export const AUTH_STORAGE_KEY = 'namlatech_auth_v1';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).replace(/\/$/, '');

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredAuth() {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.token || !parsed.user) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredAuth(authPayload) {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authPayload));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredAuth() {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function extractApiError(error, fallbackMessage) {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const firstError = Object.values(data.errors)[0];
    if (firstError) return String(firstError);
  }
  if (data?.message) {
    return String(data.message);
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please verify the backend server is running.';
  }
  if (error?.message === 'Network Error') {
    return 'Cannot reach the backend server. Please make sure the Express API is running.';
  }
  return error?.message || fallbackMessage;
}

export function extractApiFieldErrors(error) {
  const errors = error?.response?.data?.errors;
  return errors && typeof errors === 'object' ? errors : {};
}

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const stored = getStoredAuth();
  if (stored?.token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${stored.token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && unauthorizedHandler) {
      clearStoredAuth();
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);
