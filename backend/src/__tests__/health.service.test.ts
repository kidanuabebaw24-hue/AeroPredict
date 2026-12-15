import { calculateHealth, scoreToRiskLevel } from '../services/healthService';

describe('Health Calculation Service', () => {
  it('returns score 100 for all normal values', () => {
    const result = calculateHealth({
      engineTemperature: 87,
      oilPressure: 45,
      engineVibration: 0.25,
      batteryVoltage: 28.0,
      hydraulicPressure: 3000,
    });
    expect(result.score).toBe(100);
    expect(result.status).toBe('HEALTHY');
  });

  it('returns WARNING status for moderately elevated temperature', () => {
    const result = calculateHealth({
      engineTemperature: 95,
      oilPressure: 45,
      engineVibration: 0.25,
      batteryVoltage: 28.0,
      hydraulicPressure: 3000,
    });
    expect(result.status).toBe('WARNING');
    expect(result.score).toBeLessThan(100);
    expect(result.score).toBeGreaterThanOrEqual(50);
  });

  it('returns CRITICAL status for multiple critical sensor violations', () => {
    const result = calculateHealth({
      engineTemperature: 105,
      oilPressure: 25,
      engineVibration: 0.85,
      batteryVoltage: 24.5,
      hydraulicPressure: 2100,
    });
    expect(result.status).toBe('CRITICAL');
    expect(result.score).toBeLessThan(50);
  });

  it('includes contributions for each violated sensor', () => {
    const result = calculateHealth({
      engineTemperature: 105,
      oilPressure: 25,
      engineVibration: 0.25,
      batteryVoltage: 28.0,
      hydraulicPressure: 3000,
    });
    const violations = result.contributions.filter(c => c.contribution > 0);
    expect(violations.length).toBeGreaterThan(0);
  });

  it('handles null/undefined sensor values gracefully', () => {
    const result = calculateHealth({
      engineTemperature: null,
      oilPressure: null,
      engineVibration: null,
      batteryVoltage: null,
      hydraulicPressure: null,
    });
    expect(result.score).toBe(100);
  });

  describe('scoreToRiskLevel', () => {
    it('maps 80+ to Healthy', () => expect(scoreToRiskLevel(85)).toBe('Healthy'));
    it('maps 50-79 to Warning', () => expect(scoreToRiskLevel(65)).toBe('Warning'));
    it('maps <50 to Critical', () => expect(scoreToRiskLevel(40)).toBe('Critical'));
  });
});
