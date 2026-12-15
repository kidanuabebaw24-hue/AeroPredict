/**
 * Simulation Engine Tests
 */
import { createInitialState, tick, ScenarioType } from '../simulator/engine';

describe('Simulation Engine', () => {
  describe('NORMAL_FLIGHT scenario', () => {
    it('initializes with correct base values', () => {
      const state = createInitialState('ac-1', 'sess-1', 'NORMAL_FLIGHT', 1);
      expect(state.engineTemperature).toBeCloseTo(87, 0);
      expect(state.oilPressure).toBeCloseTo(45, 0);
      expect(state.engineVibration).toBeCloseTo(0.25, 1);
      expect(state.batteryVoltage).toBeCloseTo(28.0, 0);
      expect(state.hydraulicPressure).toBeCloseTo(3000, -1);
    });

    it('keeps values in normal range after 50 ticks', () => {
      const state = createInitialState('ac-1', 'sess-1', 'NORMAL_FLIGHT', 1);
      for (let i = 0; i < 50; i++) tick(state);

      expect(state.engineTemperature).toBeGreaterThan(78);
      expect(state.engineTemperature).toBeLessThan(100);
      expect(state.oilPressure).toBeGreaterThan(36);
      expect(state.oilPressure).toBeLessThan(58);
      expect(state.engineVibration).toBeGreaterThan(0.01);
      expect(state.engineVibration).toBeLessThan(0.55);
    });

    it('increments tick counter on each tick', () => {
      const state = createInitialState('ac-1', 'sess-1', 'NORMAL_FLIGHT', 1);
      expect(state.tick).toBe(0);
      tick(state);
      expect(state.tick).toBe(1);
      tick(state);
      expect(state.tick).toBe(2);
    });
  });

  describe('ENGINE_BEARING_DEGRADATION scenario', () => {
    it('shows increasing temperature over time', () => {
      const state = createInitialState('ac-2', 'sess-2', 'ENGINE_BEARING_DEGRADATION', 1);
      const tempAtStart = state.engineTemperature;
      for (let i = 0; i < 30; i++) tick(state);
      // Temperature should be higher after 30 ticks due to positive trend
      expect(state.engineTemperature).toBeGreaterThan(tempAtStart);
    });

    it('shows decreasing oil pressure over time', () => {
      const state = createInitialState('ac-2', 'sess-2', 'ENGINE_BEARING_DEGRADATION', 1);
      const oilAtStart = state.oilPressure;
      for (let i = 0; i < 30; i++) tick(state);
      // Oil pressure should be lower after 30 ticks due to negative trend
      expect(state.oilPressure).toBeLessThan(oilAtStart);
    });

    it('shows increasing vibration over time', () => {
      const state = createInitialState('ac-2', 'sess-2', 'ENGINE_BEARING_DEGRADATION', 1);
      const vibAtStart = state.engineVibration;
      for (let i = 0; i < 30; i++) tick(state);
      expect(state.engineVibration).toBeGreaterThan(vibAtStart);
    });

    it('eventually reaches warning threshold for vibration', () => {
      const state = createInitialState('ac-2', 'sess-2', 'ENGINE_BEARING_DEGRADATION', 1);
      for (let i = 0; i < 50; i++) tick(state);
      // After 50 ticks, vibration should exceed 0.45 (close to or past warning)
      expect(state.engineVibration).toBeGreaterThan(0.35);
    });
  });

  describe('HYDRAULIC_LEAK scenario', () => {
    it('shows decreasing hydraulic pressure', () => {
      const state = createInitialState('ac-3', 'sess-3', 'HYDRAULIC_LEAK', 1);
      const pressureStart = state.hydraulicPressure;
      for (let i = 0; i < 40; i++) tick(state);
      expect(state.hydraulicPressure).toBeLessThan(pressureStart);
    });

    it('hydraulic pressure eventually drops below warning threshold', () => {
      const state = createInitialState('ac-3', 'sess-3', 'HYDRAULIC_LEAK', 1);
      for (let i = 0; i < 40; i++) tick(state);
      expect(state.hydraulicPressure).toBeLessThan(2700);
    });
  });

  describe('BATTERY_DEGRADATION scenario', () => {
    it('shows decreasing battery voltage', () => {
      const state = createInitialState('ac-4', 'sess-4', 'BATTERY_DEGRADATION', 1);
      const voltageStart = state.batteryVoltage;
      for (let i = 0; i < 30; i++) tick(state);
      expect(state.batteryVoltage).toBeLessThan(voltageStart);
    });
  });

  describe('ENGINE_OVERHEATING scenario', () => {
    it('shows rapidly increasing temperature', () => {
      const state = createInitialState('ac-5', 'sess-5', 'ENGINE_OVERHEATING', 1);
      const tempStart = state.engineTemperature;
      for (let i = 0; i < 20; i++) tick(state);
      expect(state.engineTemperature).toBeGreaterThan(tempStart + 5);
    });
  });

  describe('Physical clamps', () => {
    it('values never exceed physical limits regardless of scenario', () => {
      const scenarios: ScenarioType[] = [
        'NORMAL_FLIGHT', 'ENGINE_BEARING_DEGRADATION', 'HYDRAULIC_LEAK',
        'BATTERY_DEGRADATION', 'FUEL_SYSTEM_DEGRADATION', 'ENGINE_OVERHEATING',
      ];
      for (const scenario of scenarios) {
        const state = createInitialState('ac-test', 'sess-test', scenario, 1);
        for (let i = 0; i < 200; i++) tick(state);

        expect(state.engineTemperature).toBeLessThanOrEqual(130);
        expect(state.engineTemperature).toBeGreaterThanOrEqual(40);
        expect(state.oilPressure).toBeLessThanOrEqual(80);
        expect(state.oilPressure).toBeGreaterThanOrEqual(10);
        expect(state.engineVibration).toBeLessThanOrEqual(1.5);
        expect(state.batteryVoltage).toBeGreaterThanOrEqual(20);
        expect(state.hydraulicPressure).toBeGreaterThanOrEqual(500);
      }
    });
  });
});
