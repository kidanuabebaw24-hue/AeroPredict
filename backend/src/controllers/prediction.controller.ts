import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { findAircraftById } from '../repositories/aircraft.repository';
import { getLatestReading } from '../repositories/sensor.repository';
import { runPrediction } from '../services/predictionService';
import { NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { MOCK_PREDICTIONS } from '../data/mockData';

export async function listPredictions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId, riskLevel, limit = '50' } = req.query as Record<string, string>;
    try {
      const predictions = await withDb(() => prisma.prediction.findMany({
        where: {
          ...(aircraftId && { aircraftId }),
          ...(riskLevel && { riskLevel: riskLevel as never }),
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit),
        include: { aircraft: { select: { registration: true, tailNumber: true, model: true } } },
      }));
      sendSuccess(res, predictions);
    } catch {
      let filtered = [...MOCK_PREDICTIONS] as any[];
      if (aircraftId) filtered = filtered.filter(p => p.aircraftId === aircraftId);
      if (riskLevel) filtered = filtered.filter(p => p.riskLevel === riskLevel.toUpperCase());
      sendSuccess(res, filtered.slice(0, parseInt(limit)));
    }
  } catch (err) {
    next(err);
  }
}

export async function getPredictionById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const pred = await withDb(() => prisma.prediction.findUnique({
        where: { id: req.params.id },
        include: { aircraft: true, component: true },
      }));
      if (!pred) throw new NotFoundError('Prediction');
      sendSuccess(res, pred);
    } catch (dbErr: any) {
      if (dbErr instanceof NotFoundError) throw dbErr;
      const mock = MOCK_PREDICTIONS.find(p => p.id === req.params.id);
      if (!mock) throw new NotFoundError('Prediction');
      sendSuccess(res, mock);
    }
  } catch (err) {
    next(err);
  }
}

export async function runManualPrediction(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId } = req.params;
    const aircraft = await findAircraftById(aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const latest = await getLatestReading(aircraft.id);

    const result = runPrediction({
      aircraftId: aircraft.id,
      engineTemperature: latest?.engineTemperature ?? 87,
      oilPressure: latest?.oilPressure ?? 45,
      engineVibration: latest?.engineVibration ?? 0.25,
      batteryVoltage: latest?.batteryVoltage ?? 28.0,
      hydraulicPressure: latest?.hydraulicPressure ?? 3000,
      fuelFlow: latest?.fuelFlow ?? 2400,
    });

    // Persist if significant risk (non-fatal if DB unavailable)
    let saved = null;
    if (result.riskScore > 15) {
      saved = await withDb(() => prisma.prediction.create({
        data: {
          aircraftId: (aircraft as any).id,
          riskScore: result.riskScore,
          riskLevel: result.riskLevel,
          failureType: result.failureType,
          confidence: result.confidence,
          estimatedRemainingHours: result.estimatedRemainingHours,
          explanation: result.explanation,
          recommendedAction: result.recommendedAction,
          explainableFeatures: result.explainableFeatures as object[],
          sensorSnapshot: (latest ?? {}) as object,
          modelVersion: 'rule-based-v1',
        },
      })).catch(() => null);
    }

    sendSuccess(res, { ...result, savedPrediction: saved });
  } catch (err) {
    next(err);
  }
}
