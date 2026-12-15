import { z } from 'zod';

export const StartSimulationSchema = z.object({
  aircraftId: z.string().min(1, 'aircraftId is required'),
  scenario: z.enum([
    'NORMAL_FLIGHT',
    'ENGINE_BEARING_DEGRADATION',
    'HYDRAULIC_LEAK',
    'BATTERY_DEGRADATION',
    'FUEL_SYSTEM_DEGRADATION',
    'ENGINE_OVERHEATING',
  ]).optional(),
  scenarioType: z.string().optional(),
  speed: z.number().min(0.5).max(60).optional().default(1),
}).transform((data) => {
  let sc = data.scenario;
  if (!sc && data.scenarioType) {
    const map: Record<string, any> = {
      DEGRADATION_RAPID: 'ENGINE_BEARING_DEGRADATION',
      NORMAL: 'NORMAL_FLIGHT',
      FAILING: 'ENGINE_OVERHEATING',
    };
    sc = map[data.scenarioType] || (data.scenarioType as any);
  }
  return {
    ...data,
    scenario: (sc || 'NORMAL_FLIGHT') as
      | 'NORMAL_FLIGHT'
      | 'ENGINE_BEARING_DEGRADATION'
      | 'HYDRAULIC_LEAK'
      | 'BATTERY_DEGRADATION'
      | 'FUEL_SYSTEM_DEGRADATION'
      | 'ENGINE_OVERHEATING',
  };
});

export const SessionIdParamSchema = z.object({
  sessionId: z.string().min(1),
});

export type StartSimulationInput = z.infer<typeof StartSimulationSchema>;
