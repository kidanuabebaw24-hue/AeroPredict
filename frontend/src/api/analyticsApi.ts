import apiClient from './apiClient';
import { ApiResponse } from './types';
import { ReliabilityAnalyticsData } from '../types/fleet';

export const analyticsApi = {
  async getReliability() {
    const response = await apiClient.get<ApiResponse<ReliabilityAnalyticsData>>('/analytics/reliability');
    return response.data;
  },
};

export default analyticsApi;
