import apiClient from './apiClient';
import { ApiResponse, DashboardOverviewBackend } from './types';

export const dashboardApi = {
  async getOverview() {
    const response = await apiClient.get<ApiResponse<DashboardOverviewBackend>>('/dashboard/overview');
    return response.data;
  },
};

export default dashboardApi;
