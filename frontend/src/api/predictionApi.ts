import apiClient from './apiClient';
import { ApiResponse, PredictionBackend } from './types';

export const predictionApi = {
  async getPredictions(params?: { aircraftId?: string; riskLevel?: string; limit?: number }) {
    const response = await apiClient.get<ApiResponse<PredictionBackend[]>>('/predictions', { params });
    return response.data;
  },

  async getPredictionById(id: string) {
    const response = await apiClient.get<ApiResponse<PredictionBackend>>(`/predictions/${id}`);
    return response.data;
  },

  async runManualPrediction(aircraftId: string) {
    const response = await apiClient.post<ApiResponse<PredictionBackend & { savedPrediction?: PredictionBackend }>>(`/predictions/run/${aircraftId}`);
    return response.data;
  },

  async updateMaintenanceStatus(id: string, maintenanceStatus: string) {
    const response = await apiClient.patch<ApiResponse<PredictionBackend>>(`/predictions/${id}/maintenance-status`, {
      maintenanceStatus,
    });
    return response.data;
  },
};

export default predictionApi;
