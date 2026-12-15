import { Prisma } from '@prisma/client';
import { prisma, withDb } from '../config/prisma';

export function getMockReading(aircraftId: string) {
  return {
    id: `mock-reading-${aircraftId}-${Date.now()}`,
    aircraftId,
    timestamp: new Date(),
    engineTemperature: 745.5,
    oilPressure: 49.2,
    engineVibration: 0.022,
    batteryVoltage: 28.1,
    hydraulicPressure: 3005,
    fuelFlow: 2380,
    componentId: null,
  };
}

export async function getLatestReading(aircraftId: string) {
  try {
    return await withDb(() => prisma.sensorReading.findFirst({
      where: { aircraftId },
      orderBy: { timestamp: 'desc' },
    }));
  } catch {
    return getMockReading(aircraftId) as any;
  }
}

export async function getSensorHistory(
  aircraftId: string,
  opts: {
    from?: string;
    to?: string;
    limit?: number;
    componentId?: string;
  }
) {
  const { from, to, limit = 100, componentId } = opts;

  const where: Prisma.SensorReadingWhereInput = { aircraftId };
  if (componentId) where.componentId = componentId;
  if (from || to) {
    where.timestamp = {};
    if (from) where.timestamp.gte = new Date(from);
    if (to) where.timestamp.lte = new Date(to);
  }

  try {
    return await withDb(() => prisma.sensorReading.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit,
    }));
  } catch {
    return [getMockReading(aircraftId)] as any;
  }
}

export async function getSensorTrends(aircraftId: string, windowMinutes = 30) {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);

  let readings: any[] = [];
  try {
    readings = await withDb(() => prisma.sensorReading.findMany({
      where: { aircraftId, timestamp: { gte: since } },
      orderBy: { timestamp: 'asc' },
      select: {
        timestamp: true,
        engineTemperature: true,
        oilPressure: true,
        engineVibration: true,
        batteryVoltage: true,
        hydraulicPressure: true,
        fuelFlow: true,
      },
    }));
  } catch {
    readings = [];
  }

  if (readings.length < 2) return null;

  const first = readings[0];
  const last = readings[readings.length - 1];
  const duration = (last.timestamp.getTime() - first.timestamp.getTime()) / 1000 / 60; // minutes

  function trendDir(a: number | null, b: number | null): 'up' | 'down' | 'stable' {
    if (a === null || b === null) return 'stable';
    const delta = b - a;
    if (Math.abs(delta) < 0.5) return 'stable';
    return delta > 0 ? 'up' : 'down';
  }

  return {
    windowMinutes,
    readingCount: readings.length,
    duration,
    trends: {
      engineTemperature: trendDir(first.engineTemperature, last.engineTemperature),
      oilPressure: trendDir(first.oilPressure, last.oilPressure),
      engineVibration: trendDir(first.engineVibration, last.engineVibration),
      batteryVoltage: trendDir(first.batteryVoltage, last.batteryVoltage),
      hydraulicPressure: trendDir(first.hydraulicPressure, last.hydraulicPressure),
    },
    latest: last,
    first,
  };
}
