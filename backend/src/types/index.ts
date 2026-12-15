import { UserRole } from '@prisma/client';
import { Request } from 'express';

// ─── Auth ──────────────────────────────────────────────────────
export interface JwtPayload {
  sub: string;     // user ID
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

// ─── Simulation ────────────────────────────────────────────────
export interface SimulatorState {
  aircraftId: string;
  sessionId: string;
  scenario: string;
  tick: number;
  speed: number;
  status: 'running' | 'paused' | 'stopped';

  // Live sensor state (maintained in-memory for continuity)
  engineTemperature: number;
  oilPressure: number;
  engineVibration: number;
  fuelFlow: number;
  batteryVoltage: number;
  hydraulicPressure: number;
  altitude: number;
  airspeed: number;
  outsideTemperature: number;
  exhaustGasTemp: number;
  hydraulicTemperature: number;
  fuelFlowInstability: number;
}

export interface TelemetryPayload {
  aircraftId: string;
  sessionId: string;
  scenario: string;
  tick: number;
  timestamp: string;
  engineTemperature: number;
  oilPressure: number;
  engineVibration: number;
  fuelFlow: number;
  batteryVoltage: number;
  hydraulicPressure: number;
  altitude: number;
  airspeed: number;
  outsideTemperature: number;
  exhaustGasTemp: number;
  hydraulicTemperature: number;
}

// ─── Health Calculation ────────────────────────────────────────
export interface HealthResult {
  score: number;           // 0–100
  status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
  contributions: HealthContribution[];
}

export interface HealthContribution {
  sensor: string;
  value: number;
  contribution: number;   // penalty subtracted from 100
  reason: string;
}

// ─── Prediction ────────────────────────────────────────────────
export interface PredictionInput {
  aircraftId: string;
  componentId?: string;
  engineTemperature: number;
  oilPressure: number;
  engineVibration: number;
  batteryVoltage: number;
  hydraulicPressure: number;
  fuelFlow: number;
  tick?: number;
  scenario?: string;
}

export interface PredictionResult {
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  failureType: string;
  confidence: number;
  estimatedRemainingHours: number;
  explanation: string[];
  recommendedAction: string;
  explainableFeatures: XaiFeature[];
}

export interface XaiFeature {
  name: string;
  weightPercentage: number;
  description: string;
  impactValue: string;
  direction: 'increases_risk' | 'decreases_risk';
}

// ─── Alert ─────────────────────────────────────────────────────
export interface AlertInput {
  aircraftId: string;
  componentId?: string;
  type: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  sensorValue?: number;
  threshold?: number;
  sensorName?: string;
}

// ─── Dashboard ─────────────────────────────────────────────────
export interface DashboardOverview {
  totalAircraft: number;
  healthyAircraft: number;
  warningAircraft: number;
  criticalAircraft: number;
  averageFleetHealth: number;
  activeAlerts: number;
  predictionsTodayCount: number;
  maintenanceTasks: number;
  activeSimulations: number;
  fleetAvailabilityPercent: number;
}
