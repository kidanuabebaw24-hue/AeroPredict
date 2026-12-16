/**
 * Simulation Manager
 * Orchestrates all active simulation sessions.
 * State lives in-memory; telemetry is persisted to Neon + emitted via WebSocket.
 */

import { Server as SocketServer } from 'socket.io';
import { prisma, withDb } from '../config/prisma';
import { SimulatorState, TelemetryPayload } from '../types';
import { checkAndCreateAlerts } from '../services/alertService';
import { calculateHealth } from '../services/healthService';
import { runPrediction } from '../services/predictionService';
import { createInitialState, ScenarioType, tick } from './engine';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { normalizeSubsystemCategory } from '../utils/subsystems';
import { randomUUID } from 'crypto';

interface ActiveSimulation {
  state: SimulatorState;
  intervalHandle: ReturnType<typeof setInterval> | null;
}

// In-memory store: sessionId → simulation
const activeSims = new Map<string, ActiveSimulation>();

let io: SocketServer | null = null;

export function setSocketServer(server: SocketServer): void {
  io = server;
}

// ─── Start ────────────────────────────────────────────────────

export async function startSimulation(
  aircraftId: string,
  scenario: ScenarioType,
  speed: number
): Promise<{ sessionId: string; message: string }> {
  // Stop any existing simulation for this aircraft
  const existing = findSessionByAircraftId(aircraftId);
  if (existing) {
    await stopSimulation(existing);
  }

  // Create DB session (non-fatal if DB unavailable)
  let sessionId: string;
  try {
    const dbSession = await withDb(() => prisma.simulationSession.create({
      data: {
        aircraftId,
        scenarioType: scenario,
        speed,
        status: 'RUNNING',
      },
    }));
    sessionId = dbSession.id;
  } catch {
    // DB unavailable — use in-memory UUID session
    sessionId = randomUUID();
    logger.warn(`DB unavailable. Using in-memory session: ${sessionId}`);
  }
  const state = createInitialState(aircraftId, sessionId, scenario, speed);

  const intervalMs = Math.max(100, Math.round(env.SIMULATION_INTERVAL / speed));

  const handle = setInterval(async () => {
    await tickSimulation(sessionId);
  }, intervalMs);

  activeSims.set(sessionId, { state, intervalHandle: handle });

  logger.info(`Simulation started: ${scenario} for aircraft ${aircraftId}`, { sessionId, speed });

  return { sessionId, message: `Simulation started: ${scenario}` };
}

// ─── Stop ─────────────────────────────────────────────────────

export async function stopSimulation(sessionId: string): Promise<void> {
  const sim = activeSims.get(sessionId);
  if (!sim) return;

  if (sim.intervalHandle) clearInterval(sim.intervalHandle);
  sim.state.status = 'stopped';
  activeSims.delete(sessionId);

  await withDb(() => prisma.simulationSession.update({
    where: { id: sessionId },
    data: { status: 'STOPPED', stoppedAt: new Date() },
  })).catch(() => {}); // ignore if session already gone or DB unavailable

  logger.info(`Simulation stopped`, { sessionId });
}

// ─── Pause ────────────────────────────────────────────────────

export async function pauseSimulation(sessionId: string): Promise<void> {
  const sim = activeSims.get(sessionId);
  if (!sim) {
    logger.warn(`pauseSimulation: session ${sessionId} not found (already stopped or paused)`);
    return;
  }

  if (sim.intervalHandle) {
    clearInterval(sim.intervalHandle);
    sim.intervalHandle = null;
  }
  sim.state.status = 'paused';

  await withDb(() => prisma.simulationSession.update({
    where: { id: sessionId },
    data: { status: 'PAUSED', pausedAt: new Date() },
  })).catch(() => {});

  logger.info(`Simulation paused`, { sessionId });
}

// ─── Resume ───────────────────────────────────────────────────

export async function resumeSimulation(sessionId: string): Promise<void> {
  const sim = activeSims.get(sessionId);
  if (!sim) {
    logger.warn(`resumeSimulation: session ${sessionId} not found`);
    return;
  }

  sim.state.status = 'running';

  const intervalMs = Math.max(100, Math.round(env.SIMULATION_INTERVAL / sim.state.speed));
  sim.intervalHandle = setInterval(async () => {
    await tickSimulation(sessionId);
  }, intervalMs);

  await withDb(() => prisma.simulationSession.update({
    where: { id: sessionId },
    data: { status: 'RUNNING', pausedAt: null },
  })).catch(() => {});

  logger.info(`Simulation resumed`, { sessionId });
}

export function setSimulationSpeed(sessionId: string, speed: number): boolean {
  const sim = activeSims.get(sessionId);
  if (!sim) return false;
  sim.state.speed = speed;
  if (sim.state.status === 'running') {
    if (sim.intervalHandle) clearInterval(sim.intervalHandle);
    const intervalMs = Math.max(100, Math.round(env.SIMULATION_INTERVAL / speed));
    sim.intervalHandle = setInterval(async () => {
      await tickSimulation(sessionId);
    }, intervalMs);
  }
  return true;
}

// ─── Core Tick ────────────────────────────────────────────────

async function tickSimulation(sessionId: string): Promise<void> {
  const sim = activeSims.get(sessionId);
  if (!sim || sim.state.status !== 'running') return;

  // 1. Advance simulator state
  tick(sim.state);
  const s = sim.state;

  // 2. Build telemetry payload
  const telemetry: TelemetryPayload = {
    aircraftId: s.aircraftId,
    sessionId,
    scenario: s.scenario,
    tick: s.tick,
    timestamp: new Date().toISOString(),
    engineTemperature: round(s.engineTemperature, 2),
    oilPressure: round(s.oilPressure, 2),
    engineVibration: round(s.engineVibration, 4),
    fuelFlow: round(s.fuelFlow, 1),
    batteryVoltage: round(s.batteryVoltage, 2),
    hydraulicPressure: round(s.hydraulicPressure, 1),
    altitude: s.altitude,
    airspeed: s.airspeed,
    outsideTemperature: s.outsideTemperature,
    exhaustGasTemp: round(s.exhaustGasTemp, 1),
    hydraulicTemperature: round(s.hydraulicTemperature, 2),
  };

  // 3. Persist to DB (non-fatal)
  try {
    await withDb(() => prisma.sensorReading.create({
      data: {
        aircraftId: s.aircraftId,
        simulationSessionId: sessionId,
        timestamp: new Date(telemetry.timestamp),
        engineTemperature: telemetry.engineTemperature,
        oilPressure: telemetry.oilPressure,
        engineVibration: telemetry.engineVibration,
        fuelFlow: telemetry.fuelFlow,
        batteryVoltage: telemetry.batteryVoltage,
        hydraulicPressure: telemetry.hydraulicPressure,
        altitude: telemetry.altitude,
        airspeed: telemetry.airspeed,
        outsideTemperature: telemetry.outsideTemperature,
        exhaustGasTemp: telemetry.exhaustGasTemp,
        hydraulicTemperature: telemetry.hydraulicTemperature,
        scenarioType: s.scenario,
      },
    }));
  } catch {
    // DB unavailable — skip persistence silently
  }

  // 4. Health calculation
  const health = calculateHealth({
    engineTemperature: telemetry.engineTemperature,
    oilPressure: telemetry.oilPressure,
    engineVibration: telemetry.engineVibration,
    batteryVoltage: telemetry.batteryVoltage,
    hydraulicPressure: telemetry.hydraulicPressure,
  });

  // 5. Update aircraft health score in DB (throttle: every 5 ticks)
  if (s.tick % 5 === 0) {
    withDb(() => prisma.aircraft.update({
      where: { id: s.aircraftId },
      data: { healthScore: health.score },
    })).catch(() => {});
  }

  // 6. Alert engine
  const alertIds = await checkAndCreateAlerts({
    aircraftId: s.aircraftId,
    engineTemperature: telemetry.engineTemperature,
    oilPressure: telemetry.oilPressure,
    engineVibration: telemetry.engineVibration,
    batteryVoltage: telemetry.batteryVoltage,
    hydraulicPressure: telemetry.hydraulicPressure,
  });

  // 7. Run prediction every 10 ticks
  let prediction = null;
  if (s.tick % 10 === 0) {
    const predResult = runPrediction({
      aircraftId: s.aircraftId,
      engineTemperature: telemetry.engineTemperature,
      oilPressure: telemetry.oilPressure,
      engineVibration: telemetry.engineVibration,
      batteryVoltage: telemetry.batteryVoltage,
      hydraulicPressure: telemetry.hydraulicPressure,
      fuelFlow: telemetry.fuelFlow,
      tick: s.tick,
      scenario: s.scenario,
    });

    if (predResult.riskScore > 20) {
      const subsystemCategory = normalizeSubsystemCategory(predResult.failureType) || 'Engine';
      prediction = await withDb(() => prisma.prediction.create({
        data: {
          aircraftId: s.aircraftId,
          subsystemCategory,
          riskScore: predResult.riskScore,
          riskLevel: predResult.riskLevel,
          failureType: predResult.failureType,
          confidence: predResult.confidence,
          estimatedRemainingHours: predResult.estimatedRemainingHours,
          explanation: predResult.explanation,
          recommendedAction: predResult.recommendedAction,
          explainableFeatures: predResult.explainableFeatures as object[],
          sensorSnapshot: telemetry as unknown as object,
          modelVersion: 'rule-based-v1',
        },
      })).catch(() => null);
    }
  }

  // 8. Emit via WebSocket (single broadcast; clients filter by selected aircraft)
  if (io) {
    io.emit('telemetry:update', {
      ...telemetry,
      health: {
        score: health.score,
        status: health.status,
      },
      newAlerts: alertIds,
      prediction: prediction ? {
        riskScore: prediction.riskScore,
        riskLevel: prediction.riskLevel,
        failureType: prediction.failureType,
        estimatedRemainingHours: prediction.estimatedRemainingHours,
        recommendedAction: prediction.recommendedAction,
      } : null,
    });
  }

  // 9. Update tick count in DB
  withDb(() => prisma.simulationSession.update({
    where: { id: sessionId },
    data: { tickCount: s.tick },
  })).catch(() => {});
}

// ─── Query Helpers ────────────────────────────────────────────

export function getSimulationStatus(sessionId: string): SimulatorState | null {
  return activeSims.get(sessionId)?.state ?? null;
}

export function getAllActiveSimulations(): SimulatorState[] {
  return Array.from(activeSims.values()).map(s => s.state);
}

export function findSessionByAircraftId(aircraftId: string): string | null {
  const target = aircraftId.toLowerCase();
  for (const [sessionId, sim] of activeSims.entries()) {
    const acId = sim.state.aircraftId.toLowerCase();
    if (acId === target || acId.includes(target) || target.includes(acId)) {
      return sessionId;
    }
  }
  return null;
}

export async function stopAllSimulations(): Promise<void> {
  const sessionIds = Array.from(activeSims.keys());
  await Promise.all(sessionIds.map(id => stopSimulation(id)));
}

function round(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}
