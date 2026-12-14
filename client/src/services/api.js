import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const TOKEN_KEY = 'pcm_token';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Allow the app to react to auth failures (set by AuthContext)
let onUnauthorized = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;

    if (status === 401 && onUnauthorized) {
      onUnauthorized();
    }

    const normalized = new Error(
      data?.message || error.message || 'Something went wrong. Please try again.'
    );
    normalized.status = status;
    normalized.fieldErrors = data?.errors || [];
    return Promise.reject(normalized);
  }
);

export default api;
