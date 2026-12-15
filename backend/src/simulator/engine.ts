/**
 * AeroPredict Simulation Engine
 * ==============================
 * Generates realistic time-series aircraft telemetry.
 * State is maintained in-memory; each tick advances the simulation.
 *
 * Key design principle:
 *   newValue = previousValue + trend + controlledNoise
 *
 * NOT random numbers — stateful, scenario-driven, physically plausible.
 *
 * SKYHigh Innovation Challenge 2026 — Research/Prototype System
 * All data is SIMULATED. Not real airline operational data.
 */

import { SimulatorState } from '../types';

// ─── Scenario Definitions ─────────────────────────────────────

export type ScenarioType =
  | 'NORMAL_FLIGHT'
  | 'ENGINE_BEARING_DEGRADATION'
  | 'HYDRAULIC_LEAK'
  | 'BATTERY_DEGRADATION'
  | 'FUEL_SYSTEM_DEGRADATION'
  | 'ENGINE_OVERHEATING';

interface ScenarioConfig {
  // Initial values
  initEngineTemp:       number;
  initOilPressure:      number;
  initVibration:        number;
  initBatteryVoltage:   number;
  initHydraulicPressure:number;
  initFuelFlow:         number;
  initExhaustGasTemp:   number;
  initHydraulicTemp:    number;
  // Per-tick trends (positive = increasing)
  trendEngineTemp:      number;
  trendOilPressure:     number;
  trendVibration:       number;
  trendBatteryVoltage:  number;
  trendHydraulicPressure: number;
  trendFuelFlow:        number;
  // Noise amplitudes (±)
  noiseEngineTemp:      number;
  noiseOilPressure:     number;
  noiseVibration:       number;
  noiseBatteryVoltage:  number;
  noiseHydraulicPressure: number;
  noiseFuelFlow:        number;
  // Special flags
  fuelFlowInstability:  boolean;
}

const SCENARIO_CONFIGS: Record<ScenarioType, ScenarioConfig> = {
  NORMAL_FLIGHT: {
    initEngineTemp: 87, trendEngineTemp: 0, noiseEngineTemp: 1.2,
    initOilPressure: 45, trendOilPressure: 0, noiseOilPressure: 0.8,
    initVibration: 0.25, trendVibration: 0, noiseVibration: 0.015,
    initBatteryVoltage: 28.0, trendBatteryVoltage: 0, noiseBatteryVoltage: 0.08,
    initHydraulicPressure: 3000, trendHydraulicPressure: 0, noiseHydraulicPressure: 25,
    initFuelFlow: 2400, trendFuelFlow: 0, noiseFuelFlow: 60,
    initExhaustGasTemp: 620, initHydraulicTemp: 68,
    fuelFlowInstability: false,
  },
  ENGINE_BEARING_DEGRADATION: {
    initEngineTemp: 85, trendEngineTemp: 0.50, noiseEngineTemp: 0.8,
    initOilPressure: 45, trendOilPressure: -0.35, noiseOilPressure: 0.4,
    initVibration: 0.20, trendVibration: 0.014, noiseVibration: 0.008,
    initBatteryVoltage: 28.0, trendBatteryVoltage: 0, noiseBatteryVoltage: 0.06,
    initHydraulicPressure: 3000, trendHydraulicPressure: 0, noiseHydraulicPressure: 20,
    initFuelFlow: 2400, trendFuelFlow: 5, noiseFuelFlow: 40,
    initExhaustGasTemp: 618, initHydraulicTemp: 68,
    fuelFlowInstability: false,
  },
  HYDRAULIC_LEAK: {
    initEngineTemp: 87, trendEngineTemp: 0, noiseEngineTemp: 1.0,
    initOilPressure: 45, trendOilPressure: 0, noiseOilPressure: 0.5,
    initVibration: 0.25, trendVibration: 0, noiseVibration: 0.012,
    initBatteryVoltage: 28.0, trendBatteryVoltage: 0, noiseBatteryVoltage: 0.06,
    initHydraulicPressure: 3000, trendHydraulicPressure: -16, noiseHydraulicPressure: 15,
    initFuelFlow: 2400, trendFuelFlow: 0, noiseFuelFlow: 50,
    initExhaustGasTemp: 620, initHydraulicTemp: 68,
    fuelFlowInstability: false,
  },
  BATTERY_DEGRADATION: {
    initEngineTemp: 87, trendEngineTemp: 0, noiseEngineTemp: 1.0,
    initOilPressure: 45, trendOilPressure: 0, noiseOilPressure: 0.5,
    initVibration: 0.25, trendVibration: 0, noiseVibration: 0.010,
    initBatteryVoltage: 28.2, trendBatteryVoltage: -0.06, noiseBatteryVoltage: 0.03,
    initHydraulicPressure: 3000, trendHydraulicPressure: 0, noiseHydraulicPressure: 20,
    initFuelFlow: 2400, trendFuelFlow: 0, noiseFuelFlow: 50,
    initExhaustGasTemp: 620, initHydraulicTemp: 68,
    fuelFlowInstability: false,
  },
  FUEL_SYSTEM_DEGRADATION: {
    initEngineTemp: 87, trendEngineTemp: 0.2, noiseEngineTemp: 1.5,
    initOilPressure: 45, trendOilPressure: 0, noiseOilPressure: 0.6,
    initVibration: 0.25, trendVibration: 0.003, noiseVibration: 0.015,
    initBatteryVoltage: 28.0, trendBatteryVoltage: 0, noiseBatteryVoltage: 0.07,
    initHydraulicPressure: 3000, trendHydraulicPressure: 0, noiseHydraulicPressure: 22,
    initFuelFlow: 2400, trendFuelFlow: 0, noiseFuelFlow: 500, // large noise = instability
    initExhaustGasTemp: 620, initHydraulicTemp: 68,
    fuelFlowInstability: true,
  },
  ENGINE_OVERHEATING: {
    initEngineTemp: 88, trendEngineTemp: 0.9, noiseEngineTemp: 0.6,
    initOilPressure: 44, trendOilPressure: -0.1, noiseOilPressure: 0.3,
    initVibration: 0.28, trendVibration: 0.004, noiseVibration: 0.010,
    initBatteryVoltage: 28.0, trendBatteryVoltage: 0, noiseBatteryVoltage: 0.06,
    initHydraulicPressure: 3000, trendHydraulicPressure: 0, noiseHydraulicPressure: 20,
    initFuelFlow: 2400, trendFuelFlow: 8, noiseFuelFlow: 45,
    initExhaustGasTemp: 622, initHydraulicTemp: 68,
    fuelFlowInstability: false,
  },
};

// ─── Physical Clamps (safety rails) ──────────────────────────
// Values cannot exceed real physical limits even during degradation.
const CLAMPS = {
  engineTemperature:     { min: 40,    max: 130 },
  oilPressure:           { min: 10,    max: 80 },
  engineVibration:       { min: 0.01,  max: 1.5 },
  batteryVoltage:        { min: 20,    max: 32 },
  hydraulicPressure:     { min: 500,   max: 3600 },
  fuelFlow:              { min: 800,   max: 5000 },
  exhaustGasTemp:        { min: 300,   max: 980 },
  hydraulicTemperature:  { min: 30,    max: 130 },
};

// ─── Deterministic Seeded Noise ───────────────────────────────
// Using sine-based pseudo-noise for reproducible test behavior.
function noise(amplitude: number, tick: number, offset: number): number {
  // Combination of two sine waves + small seeded pseudo-random component
  const a = Math.sin(tick * 0.371 + offset) * amplitude * 0.6;
  const b = Math.sin(tick * 1.178 + offset * 2.3) * amplitude * 0.4;
  return a + b;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// ─── State Factory ────────────────────────────────────────────

export function createInitialState(
  aircraftId: string,
  sessionId: string,
  scenario: ScenarioType,
  speed: number
): SimulatorState {
  const cfg = SCENARIO_CONFIGS[scenario];
  return {
    aircraftId,
    sessionId,
    scenario,
    tick: 0,
    speed,
    status: 'running',
    engineTemperature:    cfg.initEngineTemp,
    oilPressure:          cfg.initOilPressure,
    engineVibration:      cfg.initVibration,
    fuelFlow:             cfg.initFuelFlow,
    batteryVoltage:       cfg.initBatteryVoltage,
    hydraulicPressure:    cfg.initHydraulicPressure,
    altitude:             35000,
    airspeed:             480,
    outsideTemperature:   -55,
    exhaustGasTemp:       cfg.initExhaustGasTemp,
    hydraulicTemperature: cfg.initHydraulicTemp,
    fuelFlowInstability:  0,
  };
}

// ─── Tick Function ────────────────────────────────────────────
/**
 * Advance simulator by one tick.
 * Mutates state in-place and returns it.
 *
 * newValue = previousValue + trend + noise(amplitude, tick, sensorOffset)
 */
export function tick(state: SimulatorState): SimulatorState {
  if (state.status !== 'running') return state;

  const cfg = SCENARIO_CONFIGS[state.scenario as ScenarioType];
  const t = state.tick + 1;

  // Engine Temperature
  state.engineTemperature = clamp(
    state.engineTemperature + cfg.trendEngineTemp + noise(cfg.noiseEngineTemp, t, 1.0),
    CLAMPS.engineTemperature.min, CLAMPS.engineTemperature.max
  );

  // Oil Pressure
  state.oilPressure = clamp(
    state.oilPressure + cfg.trendOilPressure + noise(cfg.noiseOilPressure, t, 2.5),
    CLAMPS.oilPressure.min, CLAMPS.oilPressure.max
  );

  // Engine Vibration
  state.engineVibration = clamp(
    state.engineVibration + cfg.trendVibration + noise(cfg.noiseVibration, t, 3.7),
    CLAMPS.engineVibration.min, CLAMPS.engineVibration.max
  );

  // Battery Voltage
  state.batteryVoltage = clamp(
    state.batteryVoltage + cfg.trendBatteryVoltage + noise(cfg.noiseBatteryVoltage, t, 5.1),
    CLAMPS.batteryVoltage.min, CLAMPS.batteryVoltage.max
  );

  // Hydraulic Pressure
  state.hydraulicPressure = clamp(
    state.hydraulicPressure + cfg.trendHydraulicPressure + noise(cfg.noiseHydraulicPressure, t, 6.3),
    CLAMPS.hydraulicPressure.min, CLAMPS.hydraulicPressure.max
  );

  // Fuel Flow — with optional instability
  if (cfg.fuelFlowInstability) {
    // Erratic fuel delivery: large swings
    state.fuelFlow = clamp(
      state.fuelFlow + cfg.trendFuelFlow + noise(cfg.noiseFuelFlow, t, 7.8),
      CLAMPS.fuelFlow.min, CLAMPS.fuelFlow.max
    );
  } else {
    state.fuelFlow = clamp(
      state.fuelFlow + cfg.trendFuelFlow + noise(cfg.noiseFuelFlow, t, 7.8),
      CLAMPS.fuelFlow.min, CLAMPS.fuelFlow.max
    );
  }

  // Exhaust Gas Temp — tracks engine temp with offset + own trend
  state.exhaustGasTemp = clamp(
    state.exhaustGasTemp + cfg.trendEngineTemp * 5.8 + noise(cfg.noiseEngineTemp * 4, t, 8.2),
    CLAMPS.exhaustGasTemp.min, CLAMPS.exhaustGasTemp.max
  );

  // Hydraulic Temperature — rises when pressure drops (leak scenario)
  const hydraulicTempTrend = cfg.trendHydraulicPressure < 0 ? 0.08 : 0;
  state.hydraulicTemperature = clamp(
    state.hydraulicTemperature + hydraulicTempTrend + noise(0.6, t, 9.4),
    CLAMPS.hydraulicTemperature.min, CLAMPS.hydraulicTemperature.max
  );

  state.tick = t;
  return state;
}

export { SCENARIO_CONFIGS };
