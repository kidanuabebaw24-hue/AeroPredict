import apiClient from './apiClient';
import { ApiResponse, MaintenanceRecordBackend } from './types';

export const maintenanceApi = {
  async getMaintenanceList(params?: {
    aircraftId?: string;
    status?: string;
    priority?: string;
    subsystemCategory?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
  }) {
    const response = await apiClient.get<ApiResponse<MaintenanceRecordBackend[]>>('/maintenance', { params });
    return response.data;
  },

  async getMaintenanceById(id: string) {
    const response = await apiClient.get<ApiResponse<MaintenanceRecordBackend>>(`/maintenance/${id}`);
    return response.data;
  },

  async createMaintenance(data: {
    aircraftId: string;
    componentId?: string;
    subsystemCategory: string;
    predictionId?: string;
    alertId?: string;
    maintenanceType: string;
    description: string;
    recommendedAction?: string;
    technician: string;
    priority?: string;
    status?: string;
    scheduledDate: string;
    estimatedHours?: number;
    estimatedCost?: number;
    hangarLocation?: string;
    notes?: string;
  }) {
    const response = await apiClient.post<ApiResponse<MaintenanceRecordBackend>>('/maintenance', data);
    return response.data;
  },

  async updateMaintenance(
    id: string,
    data: Partial<MaintenanceRecordBackend> & {
      subsystemCategory?: string;
      resolveAlert?: boolean;
      predictionMaintenanceStatus?: string;
    }
  ) {
    const response = await apiClient.put<ApiResponse<MaintenanceRecordBackend>>(`/maintenance/${id}`, data);
    return response.data;
  },

  async updateMaintenanceStatus(
    id: string,
    data: {
      status: string;
      resolveAlert?: boolean;
      notes?: string;
      predictionMaintenanceStatus?: string;
    }
  ) {
    const response = await apiClient.patch<ApiResponse<MaintenanceRecordBackend>>(`/maintenance/${id}/status`, data);
    return response.data;
  },
};

export default maintenanceApi;
