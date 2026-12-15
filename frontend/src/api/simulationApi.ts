import apiClient from './apiClient';
import { ApiResponse, SimulationSessionBackend } from './types';

export type ScenarioTypeBackend =
  | 'NORMAL_FLIGHT'
  | 'ENGINE_BEARING_DEGRADATION'
  | 'HYDRAULIC_LEAK'
  | 'BATTERY_DEGRADATION'
  | 'FUEL_SYSTEM_DEGRADATION'
  | 'ENGINE_OVERHEATING';

export const simulationApi = {
  async start(aircraftId: string, scenario: ScenarioTypeBackend, speed: number = 1) {
    const response = await apiClient.post<ApiResponse<{ sessionId: string; message: string }>>('/simulation/start', {
      aircraftId,
      scenario,
      speed,
    });
    return response.data;
  },

  async stop(sessionId: string) {
    const response = await apiClient.post<ApiResponse<null>>(`/simulation/stop/${sessionId}`);
    return response.data;
  },

  async pause(sessionId: string) {
    const response = await apiClient.post<ApiResponse<null>>(`/simulation/pause/${sessionId}`);
    return response.data;
  },

  async resume(sessionId: string) {
    const response = await apiClient.post<ApiResponse<null>>(`/simulation/resume/${sessionId}`);
    return response.data;
  },

  async changeScenario(aircraftId: string, scenario: ScenarioTypeBackend, speed: number = 1) {
    const response = await apiClient.post<ApiResponse<{ sessionId: string; message: string }>>('/simulation/scenario', {
      aircraftId,
      scenario,
      speed,
    });
    return response.data;
  },

  async getStatus(sessionId: string) {
    const response = await apiClient.get<ApiResponse<SimulationSessionBackend & { active?: boolean }>>(`/simulation/status/${sessionId}`);
    return response.data;
  },

  async getAllStatus() {
    const response = await apiClient.get<ApiResponse<{ activeSessions: SimulationSessionBackend[]; count: number }>>('/simulation/status');
    return response.data;
  },

  async listSessions() {
    const response = await apiClient.get<ApiResponse<SimulationSessionBackend[]>>('/simulation/sessions');
    return response.data;
  },
};

export default simulationApi;
