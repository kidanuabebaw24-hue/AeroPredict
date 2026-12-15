import apiClient from './apiClient';
import { ApiResponse, AlertBackend } from './types';

export const alertApi = {
  async getAlerts(params?: { aircraftId?: string; severity?: string; status?: string; limit?: number }) {
    const response = await apiClient.get<ApiResponse<AlertBackend[]>>('/alerts', { params });
    return response.data;
  },

  async acknowledgeAlert(id: string) {
    const response = await apiClient.patch<ApiResponse<AlertBackend>>(`/alerts/${id}/acknowledge`);
    return response.data;
  },

  async resolveAlert(id: string) {
    const response = await apiClient.patch<ApiResponse<AlertBackend>>(`/alerts/${id}/resolve`);
    return response.data;
  },
};

export default alertApi;
