import apiClient from './apiClient';
import { ApiResponse } from './types';
import { AppNotification } from '../types/fleet';

export const notificationApi = {
  async getNotifications(limit = 30) {
    const response = await apiClient.get<ApiResponse<AppNotification[]>>('/notifications', { params: { limit } });
    return response.data;
  },

  async markRead(id: string) {
    const response = await apiClient.patch<ApiResponse<AppNotification>>(`/notifications/${id}/read`);
    return response.data;
  },

  async markAllRead() {
    const response = await apiClient.patch<ApiResponse<null>>('/notifications/read-all');
    return response.data;
  },
};

export default notificationApi;
