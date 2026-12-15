import apiClient from './apiClient';
import { ApiResponse, AuthResponseData, UserBackend } from './types';

export const authApi = {
  async register(data: { email: string; password: string; firstName: string; lastName: string; role?: string }) {
    const response = await apiClient.post<ApiResponse<AuthResponseData>>('/auth/register', data);
    if (response.data?.data?.token) {
      localStorage.setItem('token', response.data.data.token);
      localStorage.setItem('aeropredict_token', response.data.data.token);
    }
    return response.data;
  },

  async login(data: { email: string; password: string }) {
    const response = await apiClient.post<ApiResponse<AuthResponseData>>('/auth/login', data);
    if (response.data?.data?.token) {
      localStorage.setItem('token', response.data.data.token);
      localStorage.setItem('aeropredict_token', response.data.data.token);
    }
    return response.data;
  },

  async me() {
    const response = await apiClient.get<ApiResponse<UserBackend>>('/auth/me');
    return response.data;
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('aeropredict_token');
  },
};

export default authApi;
