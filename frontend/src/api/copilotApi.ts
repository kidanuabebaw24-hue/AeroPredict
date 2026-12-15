import apiClient from './apiClient';
import { ApiResponse, CopilotResponseBackend } from './types';

export const copilotApi = {
  async ask(aircraftId: string, question: string) {
    const response = await apiClient.post<ApiResponse<CopilotResponseBackend>>('/copilot/query', {
      aircraftId,
      question,
    });
    return response.data;
  },
};

export default copilotApi;
