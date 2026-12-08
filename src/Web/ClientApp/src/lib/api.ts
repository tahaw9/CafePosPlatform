import axios, { isAxiosError } from 'axios';
import { useAuthStore } from '../store/useAuthStore';

interface ProblemDetails {
  title?: string;
  detail?: string;
}

export function extractErrorMessage(
  error: unknown,
  fallback: string,
  options?: { includeGenericMessage?: boolean }
): string {
  if (isAxiosError<ProblemDetails>(error)) {
    const detail = error.response?.data?.detail;
    const title = error.response?.data?.title;
    if (detail) return detail;
    if (title) return title;
    if (options?.includeGenericMessage && error.message) return error.message;
    return fallback;
  }
  if (options?.includeGenericMessage && error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

// Resolve the API base URL:
// 1. VITE_API_URL — explicit override (e.g. "http://localhost:5000/api")
// 2. Aspire-injected service reference — services__webapi__https__0 / http__0
//    These contain the raw origin (e.g. "http://localhost:5234"), so we append "/api".
// 3. Fallback to "/api" (same-origin, e.g. when the SPA is served by the backend).
function resolveApiBaseUrl(): string {
  const env = import.meta.env;

  // Explicit full URL takes highest priority
  if (env.VITE_API_URL) return env.VITE_API_URL;

  // Aspire injects these when using .WithReference(web) in the AppHost
  const aspireUrl = env.services__webapi__https__0 || env.services__webapi__http__0;
  if (aspireUrl) return `${aspireUrl}/api`;

  return '/api';
}

export function getImageUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
  
  const env = import.meta.env;
  let baseUrl = '';
  
  if (env.VITE_API_URL) {
    baseUrl = env.VITE_API_URL.replace(/\/api$/, '');
  } else {
    const aspireUrl = env.services__webapi__https__0 || env.services__webapi__http__0;
    if (aspireUrl) baseUrl = aspireUrl;
  }
  
  return `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    // Get the JWT token from the Zustand store
    const token = useAuthStore.getState().token;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Under no circumstances should error responses forcefully navigate away to /admin/login.
    // The error is rejected cleanly so the calling component/modal/store handles and displays the error in-place
    // (via inline alerts, form validation messages, or toast notifications) without losing user input.
    if (error.response) {
      if (error.response.status === 401 && !error.response.data?.detail && !error.response.data?.title) {
        error.response.data = {
          title: 'عدم احراز هویت',
          detail: 'نشست کاربری شما نامعتبر یا منقضی شده است. لطفاً مجدداً وارد شوید.'
        };
      } else if (error.response.status === 403 && !error.response.data?.detail && !error.response.data?.title) {
        error.response.data = {
          title: 'عدم دسترسی',
          detail: 'شما مجوز لازم برای انجام این عملیات را ندارید.'
        };
      }
    }
    return Promise.reject(error);
  }
);

export default api;
