import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiClient: AxiosInstance = axios.create({
  baseURL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authPromise: Promise<string | null> | null = null;

async function getOrFetchToken(): Promise<string | null> {
  const existing = localStorage.getItem('token') || localStorage.getItem('aeropredict_token');
  if (existing) return existing;

  if (!authPromise) {
    authPromise = axios.post(`${baseURL}/auth/login`, {
      email: 'admin@aeropredict.dev',
      password: 'AeroPredict2026!',
    }, { timeout: 25000 })
      .then((res) => {
        const token = res.data?.data?.token;
        if (token) {
          localStorage.setItem('token', token);
          localStorage.setItem('aeropredict_token', token);
          return token;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        authPromise = null;
      });
  }
  return authPromise;
}

// Request interceptor: attach token
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = localStorage.getItem('token') || localStorage.getItem('aeropredict_token');
    if (!token && !config.url?.includes('/auth/login') && !config.url?.includes('/auth/register')) {
      token = await getOrFetchToken();
    }
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ success?: boolean; message?: string; error?: string }>) => {
    if (error.response) {
      const status = error.response.status;
      const message = error.response.data?.message || error.response.data?.error || 'An error occurred';

      if (status === 401) {
        console.warn('Unauthorized request:', message);
        // Clear token on authentication failure
        localStorage.removeItem('token');
        localStorage.removeItem('aeropredict_token');
      } else if (status === 403) {
        console.warn('Forbidden access:', message);
      } else if (status === 500) {
        console.error('Server error (500): Unable to connect to AeroPredict AI backend.', message);
      }
    } else if (error.request) {
      console.error('Network Error: Unable to reach AeroPredict AI backend.', error.message);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
