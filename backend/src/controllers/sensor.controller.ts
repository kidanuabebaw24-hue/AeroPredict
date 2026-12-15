import { Request, Response, NextFunction } from 'express';
import { findAircraftById } from '../repositories/aircraft.repository';
import { getLatestReading, getSensorHistory, getSensorTrends } from '../repositories/sensor.repository';
import { NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

export async function latestSensor(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const reading = await getLatestReading(aircraft.id);
    sendSuccess(res, reading);
  } catch (err) {
    next(err);
  }
}

export async function sensorHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const { from, to, limit, componentId } = req.query as Record<string, string>;
    const history = await getSensorHistory(aircraft.id, {
      from, to, componentId,
      limit: limit ? parseInt(limit) : 100,
    });
    sendSuccess(res, history);
  } catch (err) {
    next(err);
  }
}

export async function sensorTrends(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const aircraft = await findAircraftById(req.params.aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const { window } = req.query as Record<string, string>;
    const trends = await getSensorTrends(aircraft.id, window ? parseInt(window) : 30);
    sendSuccess(res, trends);
  } catch (err) {
    next(err);
  }
}
