/**
 * Health Calculation Service
 * Computes aircraft/component health scores from sensor readings.
 * Scores are 0–100; thresholds are configurable.
 */

import { HealthContribution, HealthResult } from '../types';

// ─── Thresholds ───────────────────────────────────────────────
// Each sensor has: warn and critical thresholds (high / low where applicable)
export const SENSOR_THRESHOLDS = {
  engineTemperature: {
    warnHigh: 93,
    criticalHigh: 100,
    warnLow: 60,
    criticalLow: 50,
    weight: 0.28, // contribution weight to overall health
  },
  oilPressure: {
    warnHigh: 65,
    criticalHigh: 75,
    warnLow: 35,
    criticalLow: 28,
    weight: 0.24,
  },
  engineVibration: {
    warnHigh: 0.55,
    criticalHigh: 0.75,
    warnLow: -Infinity,
    criticalLow: -Infinity,
    weight: 0.22,
  },
  batteryVoltage: {
    warnHigh: 30,
    criticalHigh: 32,
    warnLow: 26.5,
    criticalLow: 25,
    weight: 0.12,
  },
  hydraulicPressure: {
    warnHigh: 3400,
    criticalHigh: 3600,
    warnLow: 2500,
    criticalLow: 2200,
    weight: 0.14,
  },
};

// Penalty values subtracted per violation level
const PENALTY = {
  WARN:     8,
  CRITICAL: 25,
};

/**
 * Calculate health score from a sensor snapshot.
 * Returns score 0–100, status, and per-sensor contributions.
 */
export function calculateHealth(sensors: {
  engineTemperature?: number | null;
  oilPressure?: number | null;
  engineVibration?: number | null;
  batteryVoltage?: number | null;
  hydraulicPressure?: number | null;
}): HealthResult {
  const contributions: HealthContribution[] = [];
  let totalPenalty = 0;

  function evaluate(
    name: keyof typeof SENSOR_THRESHOLDS,
    value: number | null | undefined
  ) {
    if (value === null || value === undefined) return;
    const t = SENSOR_THRESHOLDS[name];
    let penalty = 0;
    let reason = 'Normal';

    if (value >= t.criticalHigh || value <= t.criticalLow) {
      penalty = PENALTY.CRITICAL * t.weight * 10;
      reason = value >= t.criticalHigh ? `Critically high (${value.toFixed(2)})` : `Critically low (${value.toFixed(2)})`;
    } else if (value >= t.warnHigh || value <= t.warnLow) {
      penalty = PENALTY.WARN * t.weight * 10;
      reason = value >= t.warnHigh ? `Above warning threshold (${value.toFixed(2)})` : `Below warning threshold (${value.toFixed(2)})`;
    }

    totalPenalty += penalty;
    contributions.push({ sensor: name, value, contribution: penalty, reason });
  }

  evaluate('engineTemperature', sensors.engineTemperature);
  evaluate('oilPressure', sensors.oilPressure);
  evaluate('engineVibration', sensors.engineVibration);
  evaluate('batteryVoltage', sensors.batteryVoltage);
  evaluate('hydraulicPressure', sensors.hydraulicPressure);

  const score = Math.max(0, Math.min(100, Math.round(100 - totalPenalty)));

  let status: HealthResult['status'] = 'HEALTHY';
  if (score < 50) status = 'CRITICAL';
  else if (score < 80) status = 'WARNING';

  return { score, status, contributions };
}

/**
 * Map numeric health score to frontend RiskLevel string.
 */
export function scoreToRiskLevel(score: number): 'Healthy' | 'Warning' | 'Critical' {
  if (score >= 80) return 'Healthy';
  if (score >= 50) return 'Warning';
  return 'Critical';
}
