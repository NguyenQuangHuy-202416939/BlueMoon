import axios, { type AxiosError } from 'axios';
import type { ApiError } from '../types/api';

export const TOKEN_STORAGE_KEY = 'bluemoon_token';
export const UNAUTHORIZED_EVENT = 'bluemoon:unauthorized';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/api/auth/login')) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (hadToken) {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }
    }
    return Promise.reject(error);
  },
);

export default axiosClient;
