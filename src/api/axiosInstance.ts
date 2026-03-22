import axios, { type AxiosInstance, type InternalAxiosRequestConfig, type AxiosResponse, type AxiosError } from 'axios';

export const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';
export const API_KEY  = import.meta.env.VITE_API_KEY ?? '';

const SESSION_KEY = 'fs_auth';

const getToken = (): string | null => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw)?.token ?? null;
  } catch { return null; }
};

const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken();
    if (token) config.headers['Authorization'] = `Bearer ${token}`;
    if (API_KEY) config.headers['x-api-key'] = API_KEY;
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (res: AxiosResponse) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const msg = (error.response.data as any)?.message ?? '';
      if (!msg.includes('API key')) {
        try { sessionStorage.removeItem(SESSION_KEY); } catch {}
        window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
