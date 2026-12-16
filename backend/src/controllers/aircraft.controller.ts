import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { findAllAircraft, findAircraftById, createAircraft, updateAircraft, deleteAircraft } from '../repositories/aircraft.repository';
import { getLatestReading, getSensorHistory } from '../repositories/sensor.repository';
import { calculateHealth } from '../services/healthService';
import { NotFoundError } from '../utils/errors';
import { sendSuccess, sendPaginated } from '../utils/response';
import { CreateAircraftInput, UpdateAircraftInput } from '../validators/aircraft.validator';
import { MOCK_PREDICTIONS, MOCK_MAINTENANCE } from '../data/mockData';

export async function listAircraft(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit, status, search } = req.query as Record<string, string>;
    const result = await findAllAircraft({
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
      status: status as never,
      search,
    });
    sendPaginated(res, result.data, result.total, parseInt(page ?? '1'), parseInt(limit ?? '20'));
  } catch (err) {
    next(err);
  }
}

export async function getAircraft(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');
    sendSuccess(res, aircraft);
  } catch (err) {
    next(err);
  }
}

export async function addAircraft(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body as CreateAircraftInput;
    const aircraft = await createAircraft({
      registration: data.registration,
      tailNumber: data.tailNumber,
      name: data.name,
      model: data.model,
      manufacturer: data.manufacturer,
      airline: data.airline,
      serialNumber: data.serialNumber,
      yearOfManufacture: data.yearOfManufacture,
      totalFlightHours: data.totalFlightHours ?? 0,
      totalFlightCycles: data.totalFlightCycles ?? 0,
      assignedHangar: data.assignedHangar,
      imageUrl: data.imageUrl,
    });
    sendSuccess(res, aircraft, 'Aircraft created', 201);
  } catch (err) {
    next(err);
  }
}

export async function editAircraft(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body as UpdateAircraftInput;
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');
    const updated = await updateAircraft(aircraft.id, data);
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function removeAircraft(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');
    await deleteAircraft(aircraft.id);
    sendSuccess(res, null, 'Aircraft deleted');
  } catch (err) {
    next(err);
  }
}

export async function getAircraftHealth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const latest = await getLatestReading(aircraft.id);
    const health = latest
      ? calculateHealth({
          engineTemperature: latest.engineTemperature,
          oilPressure: latest.oilPressure,
          engineVibration: latest.engineVibration,
          batteryVoltage: latest.batteryVoltage,
          hydraulicPressure: latest.hydraulicPressure,
        })
      : { score: aircraft.healthScore, status: 'HEALTHY' as const, contributions: [] };

    sendSuccess(res, { aircraftId: aircraft.id, registration: aircraft.registration, ...health, latestReading: latest });
  } catch (err) {
    next(err);
  }
}

export async function getAircraftComponents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');

    try {
      const components = await withDb(() => prisma.aircraftComponent.findMany({
        where: { aircraftId: aircraft.id },
        orderBy: { name: 'asc' },
      }));
      sendSuccess(res, components);
    } catch {
      // Return attached components or fallback defaults
      const comps = (aircraft as any).components ?? [
        { id: `comp-${aircraft.id}-1`, aircraftId: aircraft.id, name: 'Engine 1 (Rolls-Royce Trent XWB)', type: 'ENGINE', status: 'NORMAL', healthScore: (aircraft as any).healthScore ?? 92 },
        { id: `comp-${aircraft.id}-2`, aircraftId: aircraft.id, name: 'Engine 2 (Rolls-Royce Trent XWB)', type: 'ENGINE', status: 'NORMAL', healthScore: (aircraft as any).healthScore ?? 92 },
        { id: `comp-${aircraft.id}-3`, aircraftId: aircraft.id, name: 'Hydraulic System 3000 PSI', type: 'HYDRAULIC', status: 'NORMAL', healthScore: 90 },
        { id: `comp-${aircraft.id}-4`, aircraftId: aircraft.id, name: 'Main Landing Gear Assembly', type: 'LANDING_GEAR', status: 'NORMAL', healthScore: 88 },
        { id: `comp-${aircraft.id}-5`, aircraftId: aircraft.id, name: 'Main 28V DC Battery Bus', type: 'ELECTRICAL', status: 'NORMAL', healthScore: 95 },
      ];
      sendSuccess(res, comps);
    }
  } catch (err) {
    next(err);
  }
}

export async function getAircraftTelemetry(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const { from, to, limit = '50' } = req.query as Record<string, string>;
    const history = await getSensorHistory(aircraft.id, { from, to, limit: parseInt(limit) });
    sendSuccess(res, history);
  } catch (err) {
    next(err);
  }
}

export async function getAircraftPredictions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');

    try {
      const predictions = await withDb(() => prisma.prediction.findMany({
        where: { aircraftId: aircraft.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          component: { select: { id: true, name: true, type: true } },
          maintenanceRecords: {
            orderBy: { createdAt: 'desc' },
            take: 3,
            select: { id: true, taskCode: true, status: true, priority: true, subsystemCategory: true },
          },
        },
      }));
      sendSuccess(res, predictions);
    } catch {
      const preds = MOCK_PREDICTIONS.filter(p => p.aircraftId === aircraft.id);
      sendSuccess(res, preds);
    }
  } catch (err) {
    next(err);
  }
}

export async function getAircraftMaintenance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.id);
    if (!aircraft) throw new NotFoundError('Aircraft');

    try {
      const records = await withDb(() => prisma.maintenanceRecord.findMany({
        where: { aircraftId: aircraft.id },
        orderBy: { createdAt: 'desc' },
        include: {
          aircraft: { select: { registration: true, tailNumber: true, model: true } },
          component: { select: { id: true, name: true, type: true } },
          prediction: { select: { id: true, riskLevel: true, maintenanceStatus: true } },
          alert: { select: { id: true, title: true, status: true } },
        },
      }));
      sendSuccess(res, records);
    } catch {
      const records = MOCK_MAINTENANCE.filter(m => m.aircraftId === aircraft.id);
      sendSuccess(res, records);
    }
  } catch (err) {
    next(err);
  }
}
