import apiClient from './apiClient';
import { ApiResponse } from './types';
import { AuditLogEntry } from '../types/fleet';

export const auditApi = {
  async getAuditLogs(limit = 50) {
    const response = await apiClient.get<ApiResponse<AuditLogEntry[]>>('/audit-logs', { params: { limit } });
    return response.data;
  },
};

export default auditApi;
