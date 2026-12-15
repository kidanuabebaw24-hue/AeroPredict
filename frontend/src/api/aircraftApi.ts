import apiClient from './apiClient';
import { ApiResponse, AircraftBackend, AircraftComponentBackend, SensorReadingBackend, PredictionBackend, MaintenanceRecordBackend } from './types';

export const aircraftApi = {
  async getAircraftList(params?: { page?: number; limit?: number; status?: string; search?: string }) {
    const response = await apiClient.get<ApiResponse<AircraftBackend[]>>('/aircraft', { params });
    return response.data;
  },

  async getAircraftById(id: string) {
    const response = await apiClient.get<ApiResponse<AircraftBackend>>(`/aircraft/${id}`);
    return response.data;
  },

  async getAircraftHealth(id: string) {
    const response = await apiClient.get<ApiResponse<{
      aircraftId: string;
      registration: string;
      score: number;
      status: string;
      contributions: Array<{ sensor: string; value: number; contribution: number; reason: string }>;
      latestReading?: SensorReadingBackend;
    }>>(`/aircraft/${id}/health`);
    return response.data;
  },

  async getAircraftComponents(id: string) {
    const response = await apiClient.get<ApiResponse<AircraftComponentBackend[]>>(`/aircraft/${id}/components`);
    return response.data;
  },

  async getAircraftTelemetry(id: string, params?: { from?: string; to?: string; limit?: number }) {
    const response = await apiClient.get<ApiResponse<SensorReadingBackend[]>>(`/aircraft/${id}/telemetry`, { params });
    return response.data;
  },

  async getAircraftPredictions(id: string) {
    const response = await apiClient.get<ApiResponse<PredictionBackend[]>>(`/aircraft/${id}/predictions`);
    return response.data;
  },

  async getAircraftMaintenance(id: string) {
    const response = await apiClient.get<ApiResponse<MaintenanceRecordBackend[]>>(`/aircraft/${id}/maintenance`);
    return response.data;
  },

  async addAircraft(data: Partial<AircraftBackend>) {
    const response = await apiClient.post<ApiResponse<AircraftBackend>>('/aircraft', data);
    return response.data;
  },

  async updateAircraft(id: string, data: Partial<AircraftBackend>) {
    const response = await apiClient.put<ApiResponse<AircraftBackend>>(`/aircraft/${id}`, data);
    return response.data;
  },

  async deleteAircraft(id: string) {
    const response = await apiClient.delete<ApiResponse<null>>(`/aircraft/${id}`);
    return response.data;
  },
};

export default aircraftApi;
