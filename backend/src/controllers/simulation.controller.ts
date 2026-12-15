import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { findAircraftById } from '../repositories/aircraft.repository';
import {
  startSimulation,
  stopSimulation,
  pauseSimulation,
  resumeSimulation,
  getSimulationStatus,
  getAllActiveSimulations,
  findSessionByAircraftId,
} from '../simulator/manager';
import { NotFoundError, AppError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { StartSimulationInput } from '../validators/simulation.validator';
import { ScenarioType } from '../simulator/engine';

export async function startSim(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId, scenario, speed } = req.body as StartSimulationInput;

    // Resolve aircraft by registration or ID (falls back to mock data if DB unavailable)
    const aircraft = await findAircraftById(aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const result = await startSimulation((aircraft as any).id, scenario as ScenarioType, speed ?? 1);
    sendSuccess(res, result, `Simulation started: ${scenario}`);
  } catch (err) {
    next(err);
  }
}

export async function stopSim(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { sessionId } = req.params;
    await stopSimulation(sessionId);
    sendSuccess(res, null, 'Simulation stopped');
  } catch (err) {
    next(err);
  }
}

export async function pauseSim(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { sessionId } = req.params;
    await pauseSimulation(sessionId);
    sendSuccess(res, null, 'Simulation paused');
  } catch (err) {
    next(err);
  }
}

export async function resumeSim(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { sessionId } = req.params;
    await resumeSimulation(sessionId);
    sendSuccess(res, null, 'Simulation resumed');
  } catch (err) {
    next(err);
  }
}

export async function getSimStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { sessionId } = req.params;
    const state = getSimulationStatus(sessionId);
    if (!state) {
      // Check DB for historical session, gracefully fall back if DB unavailable
      try {
        const dbSession = await prisma.simulationSession.findUnique({ where: { id: sessionId } });
        if (!dbSession) throw new NotFoundError('Simulation session');
        sendSuccess(res, { ...dbSession, active: false });
      } catch (dbErr: any) {
        if (dbErr?.statusCode === 404) throw dbErr;
        throw new NotFoundError('Simulation session');
      }
      return;
    }
    sendSuccess(res, { ...state, active: true });
  } catch (err) {
    next(err);
  }
}

export async function getAllSimStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const active = getAllActiveSimulations();
    sendSuccess(res, { activeSessions: active, count: active.length });
  } catch (err) {
    next(err);
  }
}

export async function listSessions(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const sessions = await prisma.simulationSession.findMany({
        orderBy: { startedAt: 'desc' },
        take: 50,
      });
      sendSuccess(res, sessions);
    } catch {
      // DB unavailable — return active in-memory sessions
      const active = getAllActiveSimulations();
      sendSuccess(res, active);
    }
  } catch (err) {
    next(err);
  }
}

export async function changeScenario(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId, scenario, speed } = req.body as StartSimulationInput;
    const aircraft = await findAircraftById(aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    // Stop existing and start new
    const existingSession = findSessionByAircraftId((aircraft as any).id);
    if (existingSession) await stopSimulation(existingSession);

    const result = await startSimulation((aircraft as any).id, scenario as ScenarioType, speed ?? 1);
    sendSuccess(res, result, `Scenario changed to: ${scenario}`);
  } catch (err) {
    next(err);
  }
}
