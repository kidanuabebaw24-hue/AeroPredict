import apiClient from './apiClient';
import { ApiResponse, MaintenanceRecordBackend } from './types';

export const maintenanceApi = {
  async getMaintenanceList(params?: { aircraftId?: string; status?: string; priority?: string; limit?: number }) {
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
    maintenanceType: string;
    description: string;
    technician: string;
    priority?: string;
    scheduledDate: string;
    estimatedHours?: number;
    estimatedCost?: number;
    hangarLocation?: string;
    notes?: string;
  }) {
    const response = await apiClient.post<ApiResponse<MaintenanceRecordBackend>>('/maintenance', data);
    return response.data;
  },

  async updateMaintenance(id: string, data: Partial<MaintenanceRecordBackend>) {
    const response = await apiClient.put<ApiResponse<MaintenanceRecordBackend>>(`/maintenance/${id}`, data);
    return response.data;
  },
};

export default maintenanceApi;
