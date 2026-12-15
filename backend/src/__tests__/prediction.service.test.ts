import { runPrediction } from '../services/predictionService';

const NORMAL_INPUT = {
  aircraftId: 'ap-001',
  engineTemperature: 87,
  oilPressure: 45,
  engineVibration: 0.25,
  batteryVoltage: 28.0,
  hydraulicPressure: 3000,
  fuelFlow: 2400,
};

describe('Prediction Service', () => {
  describe('Normal conditions', () => {
    it('returns LOW risk for all-normal sensors', () => {
      const result = runPrediction(NORMAL_INPUT);
      expect(result.riskLevel).toBe('LOW');
      expect(result.riskScore).toBeLessThan(25);
    });

    it('returns high estimated remaining hours for normal conditions', () => {
      const result = runPrediction(NORMAL_INPUT);
      expect(result.estimatedRemainingHours).toBeGreaterThan(500);
    });
  });

  describe('Engine bearing degradation detection', () => {
    it('detects high vibration + low oil + high temp as bearing degradation', () => {
      const result = runPrediction({
        ...NORMAL_INPUT,
        engineVibration: 0.72,
        oilPressure: 29,
        engineTemperature: 96,
        tick: 30,
      });
      expect(result.failureType).toBe('Engine Bearing Degradation');
      expect(result.riskScore).toBeGreaterThan(50);
      expect(result.riskLevel).toBe('CRITICAL');
    });

    it('includes engine-specific features in explainable output', () => {
      const result = runPrediction({
        ...NORMAL_INPUT,
        engineVibration: 0.72,
        oilPressure: 29,
        tick: 25,
      });
      const featureNames = result.explainableFeatures.map(f => f.name);
      expect(featureNames.some(n => n.includes('Vibration') || n.includes('Oil'))).toBe(true);
    });
  });

  describe('Hydraulic leak detection', () => {
    it('detects low hydraulic pressure as hydraulic leak', () => {
      const result = runPrediction({
        ...NORMAL_INPUT,
        hydraulicPressure: 2200,
        tick: 20,
      });
      expect(result.failureType).toBe('Hydraulic System Leak');
      expect(result.riskScore).toBeGreaterThan(30);
    });
  });

  describe('Battery degradation detection', () => {
    it('detects low battery voltage', () => {
      const result = runPrediction({
        ...NORMAL_INPUT,
        batteryVoltage: 26.2,
        tick: 20,
      });
      expect(result.failureType).toBe('Battery Degradation');
    });
  });

  describe('Engine overheating detection', () => {
    it('detects critical temperature as overheating', () => {
      const result = runPrediction({
        ...NORMAL_INPUT,
        engineTemperature: 104,
        tick: 10,
      });
      expect(result.failureType).toBe('Engine Overheating');
      expect(result.riskScore).toBeGreaterThan(40);
    });
  });

  describe('Prediction structure', () => {
    it('always returns required fields', () => {
      const result = runPrediction(NORMAL_INPUT);
      expect(result).toHaveProperty('riskScore');
      expect(result).toHaveProperty('riskLevel');
      expect(result).toHaveProperty('failureType');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('estimatedRemainingHours');
      expect(result).toHaveProperty('explanation');
      expect(result).toHaveProperty('recommendedAction');
      expect(result).toHaveProperty('explainableFeatures');
    });

    it('riskScore is always between 0 and 100', () => {
      const inputs = [
        NORMAL_INPUT,
        { ...NORMAL_INPUT, engineTemperature: 115, oilPressure: 20, engineVibration: 0.95 },
        { ...NORMAL_INPUT, hydraulicPressure: 1800 },
      ];
      for (const input of inputs) {
        const result = runPrediction(input);
        expect(result.riskScore).toBeGreaterThanOrEqual(0);
        expect(result.riskScore).toBeLessThanOrEqual(100);
      }
    });
  });
});
