/**
 * Prediction Service (Rule-Based Prototype)
 * SKYHigh Innovation Challenge 2026
 *
 * This is a rule-based prediction engine designed as a REPLACEABLE interface.
 * The service can later be swapped for a Python ML microservice by changing
 * only the `runPrediction` function implementation.
 *
 * Architecture note:
 *   Current: rule-based heuristics (research prototype)
 *   Future:  HTTP call to Python FastAPI ML service
 *            e.g. await axios.post('http://ml-service/predict', input)
 */

import { PredictionInput, PredictionResult, XaiFeature } from '../types';
import { SENSOR_THRESHOLDS } from './healthService';

// ─── Rule Thresholds ──────────────────────────────────────────
const RULES = {
  engineBearingDegradation: {
    vibrationHigh: 0.50,
    vibrationCritical: 0.70,
    tempHigh: 93,
    tempCritical: 100,
    oilLow: 38,
    oilCritical: 30,
  },
  hydraulicLeak: {
    pressureLow: 2600,
    pressureCritical: 2300,
  },
  batteryDegradation: {
    voltageLow: 26.8,
    voltageCritical: 25.5,
  },
  fuelSystemDegradation: {
    fuelFlowInstabilityThreshold: 400,
  },
  engineOverheating: {
    tempHigh: 95,
    tempCritical: 102,
  },
};

/**
 * Primary prediction entry point.
 * Evaluates sensor data against rules and returns a structured prediction.
 * Structured to be REPLACEABLE with a real ML model.
 */
export function runPrediction(input: PredictionInput): PredictionResult {
  const detections = detectFailureModes(input);

  if (detections.length === 0) {
    return buildHealthyPrediction(input);
  }

  // Pick the highest-risk detection
  detections.sort((a, b) => b.riskScore - a.riskScore);
  return detections[0];
}

// ─── Failure Mode Detectors ────────────────────────────────────

function detectFailureModes(input: PredictionInput): PredictionResult[] {
  const results: PredictionResult[] = [];

  const bearingResult = detectEngineBearingDegradation(input);
  if (bearingResult) results.push(bearingResult);

  const hydraulicResult = detectHydraulicLeak(input);
  if (hydraulicResult) results.push(hydraulicResult);

  const batteryResult = detectBatteryDegradation(input);
  if (batteryResult) results.push(batteryResult);

  const overheatResult = detectEngineOverheating(input);
  if (overheatResult) results.push(overheatResult);

  return results;
}

function detectEngineBearingDegradation(input: PredictionInput): PredictionResult | null {
  const { engineVibration, engineTemperature, oilPressure, tick = 0 } = input;
  const r = RULES.engineBearingDegradation;

  const vibHigh = engineVibration > r.vibrationHigh;
  const vibCritical = engineVibration > r.vibrationCritical;
  const tempHigh = engineTemperature > r.tempHigh;
  const oilLow = oilPressure < r.oilLow;
  const oilCritical = oilPressure < r.oilCritical;

  if (!vibHigh && !tempHigh && !oilLow) return null;

  // Score each factor
  let riskScore = 0;
  const features: XaiFeature[] = [];
  const explanation: string[] = [];

  if (vibCritical) {
    riskScore += 38;
    features.push({ name: 'Engine Vibration', weightPercentage: 38, description: `Vibration ${engineVibration.toFixed(3)} g exceeds critical threshold (${r.vibrationCritical} g)`, impactValue: `${engineVibration.toFixed(3)} g`, direction: 'increases_risk' });
    explanation.push(`Engine vibration critically elevated at ${engineVibration.toFixed(3)} g`);
  } else if (vibHigh) {
    riskScore += 22;
    features.push({ name: 'Engine Vibration', weightPercentage: 22, description: `Vibration ${engineVibration.toFixed(3)} g above warning threshold (${r.vibrationHigh} g)`, impactValue: `${engineVibration.toFixed(3)} g`, direction: 'increases_risk' });
    explanation.push(`Engine vibration elevated at ${engineVibration.toFixed(3)} g`);
  }

  if (tempHigh) {
    const penalty = engineTemperature > r.tempCritical ? 28 : 18;
    riskScore += penalty;
    features.push({ name: 'Engine Temperature', weightPercentage: penalty, description: `Temperature ${engineTemperature.toFixed(1)}°C above normal operating range`, impactValue: `${engineTemperature.toFixed(1)}°C`, direction: 'increases_risk' });
    explanation.push(`Engine temperature elevated at ${engineTemperature.toFixed(1)}°C`);
  }

  if (oilCritical) {
    riskScore += 28;
    features.push({ name: 'Oil Pressure', weightPercentage: 28, description: `Oil pressure ${oilPressure.toFixed(1)} PSI critically low (threshold: ${r.oilCritical} PSI)`, impactValue: `${oilPressure.toFixed(1)} PSI`, direction: 'increases_risk' });
    explanation.push(`Oil pressure critically low at ${oilPressure.toFixed(1)} PSI`);
  } else if (oilLow) {
    riskScore += 16;
    features.push({ name: 'Oil Pressure', weightPercentage: 16, description: `Oil pressure ${oilPressure.toFixed(1)} PSI below normal range (${r.oilLow} PSI)`, impactValue: `${oilPressure.toFixed(1)} PSI`, direction: 'increases_risk' });
    explanation.push(`Oil pressure below normal at ${oilPressure.toFixed(1)} PSI`);
  }

  // Tick factor — longer degradation = higher confidence
  riskScore = Math.min(99, riskScore + Math.min(tick * 0.4, 15));

  const rul = estimateRUL(riskScore, 'ENGINE_BEARING_DEGRADATION', tick);
  const confidence = Math.min(99, 72 + Math.min(tick * 0.5, 25));

  return {
    riskScore: Math.round(riskScore),
    riskLevel: toRiskLevel(riskScore),
    failureType: 'Engine Bearing Degradation',
    confidence: Math.round(confidence),
    estimatedRemainingHours: rul,
    explanation,
    recommendedAction: 'Schedule borescope inspection and engine bearing assessment. Monitor oil pressure trends closely.',
    explainableFeatures: normaliseWeights(features),
  };
}

function detectHydraulicLeak(input: PredictionInput): PredictionResult | null {
  const { hydraulicPressure, tick = 0 } = input;
  const r = RULES.hydraulicLeak;

  if (hydraulicPressure >= r.pressureLow) return null;

  const isCritical = hydraulicPressure < r.pressureCritical;
  const riskScore = isCritical
    ? Math.min(99, 65 + Math.min(tick * 0.6, 30))
    : Math.min(75, 40 + Math.min(tick * 0.4, 25));

  return {
    riskScore: Math.round(riskScore),
    riskLevel: toRiskLevel(riskScore),
    failureType: 'Hydraulic System Leak',
    confidence: Math.round(Math.min(95, 68 + Math.min(tick * 0.4, 25))),
    estimatedRemainingHours: estimateRUL(riskScore, 'HYDRAULIC_LEAK', tick),
    explanation: [`Hydraulic pressure ${hydraulicPressure.toFixed(0)} PSI — ${isCritical ? 'critically' : ''} below normal range (3000 PSI)`],
    recommendedAction: 'Inspect hydraulic lines, seals, and actuators for leaks. Check fluid reservoir level.',
    explainableFeatures: [{
      name: 'Hydraulic Pressure',
      weightPercentage: 100,
      description: `System pressure ${hydraulicPressure.toFixed(0)} PSI — expected 2800–3200 PSI`,
      impactValue: `${hydraulicPressure.toFixed(0)} PSI`,
      direction: 'increases_risk',
    }],
  };
}

function detectBatteryDegradation(input: PredictionInput): PredictionResult | null {
  const { batteryVoltage, tick = 0 } = input;
  const r = RULES.batteryDegradation;

  if (batteryVoltage >= r.voltageLow) return null;

  const isCritical = batteryVoltage < r.voltageCritical;
  const riskScore = isCritical
    ? Math.min(99, 60 + Math.min(tick * 0.5, 35))
    : Math.min(70, 35 + Math.min(tick * 0.3, 30));

  return {
    riskScore: Math.round(riskScore),
    riskLevel: toRiskLevel(riskScore),
    failureType: 'Battery Degradation',
    confidence: Math.round(Math.min(92, 65 + Math.min(tick * 0.35, 25))),
    estimatedRemainingHours: estimateRUL(riskScore, 'BATTERY_DEGRADATION', tick),
    explanation: [`Battery voltage ${batteryVoltage.toFixed(1)} V — below normal range (27–29 V). Capacity degradation detected.`],
    recommendedAction: 'Perform battery capacity test. Schedule battery replacement if capacity below 80%.',
    explainableFeatures: [{
      name: 'Battery Voltage',
      weightPercentage: 100,
      description: `Voltage ${batteryVoltage.toFixed(1)} V — expected 27.0–29.0 V`,
      impactValue: `${batteryVoltage.toFixed(1)} V`,
      direction: 'increases_risk',
    }],
  };
}

function detectEngineOverheating(input: PredictionInput): PredictionResult | null {
  const { engineTemperature, tick = 0 } = input;
  const r = RULES.engineOverheating;

  if (engineTemperature < r.tempHigh) return null;

  const isCritical = engineTemperature >= r.tempCritical;
  const riskScore = isCritical
    ? Math.min(99, 70 + Math.min(tick * 0.5, 28))
    : Math.min(80, 45 + Math.min(tick * 0.4, 28));

  return {
    riskScore: Math.round(riskScore),
    riskLevel: toRiskLevel(riskScore),
    failureType: 'Engine Overheating',
    confidence: Math.round(Math.min(96, 70 + Math.min(tick * 0.4, 24))),
    estimatedRemainingHours: estimateRUL(riskScore, 'ENGINE_OVERHEATING', tick),
    explanation: [`Engine temperature ${engineTemperature.toFixed(1)}°C — ${isCritical ? 'CRITICAL thermal event' : 'above warning threshold'}`],
    recommendedAction: 'Reduce engine power immediately. Inspect cooling system, oil cooler, and thermal management components.',
    explainableFeatures: [{
      name: 'Engine Temperature',
      weightPercentage: 100,
      description: `Temperature ${engineTemperature.toFixed(1)}°C — critical threshold is ${r.tempCritical}°C`,
      impactValue: `${engineTemperature.toFixed(1)}°C`,
      direction: 'increases_risk',
    }],
  };
}

function buildHealthyPrediction(_input: PredictionInput): PredictionResult {
  return {
    riskScore: Math.floor(5 + Math.random() * 12),
    riskLevel: 'LOW',
    failureType: 'None Detected',
    confidence: Math.floor(85 + Math.random() * 10),
    estimatedRemainingHours: Math.floor(1200 + Math.random() * 800),
    explanation: ['All monitored parameters within normal operating ranges.'],
    recommendedAction: 'Continue routine monitoring. Maintain scheduled maintenance intervals.',
    explainableFeatures: [],
  };
}

// ─── Helpers ──────────────────────────────────────────────────

function toRiskLevel(score: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  if (score >= 75) return 'CRITICAL';
  if (score >= 50) return 'HIGH';
  if (score >= 25) return 'MEDIUM';
  return 'LOW';
}

function estimateRUL(riskScore: number, scenario: string, tick: number): number {
  // RUL decreases as risk increases and tick advances
  const baseHours: Record<string, number> = {
    ENGINE_BEARING_DEGRADATION: 200,
    HYDRAULIC_LEAK:             150,
    BATTERY_DEGRADATION:        300,
    FUEL_SYSTEM_DEGRADATION:    250,
    ENGINE_OVERHEATING:         80,
  };
  const base = baseHours[scenario] ?? 400;
  const decayFactor = riskScore / 100;
  const tickDecay = tick * 0.8;
  return Math.max(5, Math.round(base * (1 - decayFactor) - tickDecay));
}

function normaliseWeights(features: XaiFeature[]): XaiFeature[] {
  const total = features.reduce((s, f) => s + f.weightPercentage, 0);
  if (total === 0) return features;
  return features.map(f => ({ ...f, weightPercentage: Math.round((f.weightPercentage / total) * 100) }));
}
