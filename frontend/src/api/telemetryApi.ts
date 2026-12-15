import apiClient from './apiClient';
import { ApiResponse, SensorReadingBackend } from './types';

export const telemetryApi = {
  async getLatest(aircraftId: string) {
    const response = await apiClient.get<ApiResponse<SensorReadingBackend>>(`/sensors/latest/${aircraftId}`);
    return response.data;
  },

  async getHistory(aircraftId: string, params?: { from?: string; to?: string; limit?: number; componentId?: string }) {
    const response = await apiClient.get<ApiResponse<SensorReadingBackend[]>>(`/sensors/history/${aircraftId}`, { params });
    return response.data;
  },

  async getTrends(aircraftId: string, window?: number) {
    const response = await apiClient.get<ApiResponse<{
      aircraftId: string;
      windowSize: number;
      readingCount: number;
      trends: Record<string, { current: number; average: number; min: number; max: number; stdDev: number; delta: number }>;
    }>>(`/sensors/${aircraftId}/trends`, { params: { window } });
    return response.data;
  },
};

export default telemetryApi;
