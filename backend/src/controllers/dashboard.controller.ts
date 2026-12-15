import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { getAllActiveSimulations } from '../simulator/manager';
import { sendSuccess } from '../utils/response';
import { MOCK_AIRCRAFT, MOCK_ALERTS, MOCK_PREDICTIONS, MOCK_MAINTENANCE } from '../data/mockData';

export async function getDashboardOverview(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let totalAircraft: number;
    let healthyAircraft: number;
    let warningAircraft: number;
    let criticalAircraft: number;
    let avgHealth: number;
    let activeAlerts: number;
    let predictionsTodayCount: number;
    let maintenanceTasks: number;

    try {
      const [
        dbTotalAircraft,
        dbActiveAlerts,
        dbPredictionsTodayCount,
        dbMaintenanceTasks,
        allAircraft,
      ] = await Promise.all([
        withDb(() => prisma.aircraft.count()),
        withDb(() => prisma.alert.count({ where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] } } })),
        withDb(() => prisma.prediction.count({ where: { createdAt: { gte: today } } })),
        withDb(() => prisma.maintenanceRecord.count({ where: { status: { in: ['PENDING', 'IN_PROGRESS'] } } })),
        withDb(() => prisma.aircraft.findMany({ select: { healthScore: true, status: true } })),
      ]);

      totalAircraft = dbTotalAircraft;
      activeAlerts = dbActiveAlerts;
      predictionsTodayCount = dbPredictionsTodayCount;
      maintenanceTasks = dbMaintenanceTasks;
      healthyAircraft = allAircraft.filter(a => a.healthScore >= 80).length;
      warningAircraft = allAircraft.filter(a => a.healthScore >= 50 && a.healthScore < 80).length;
      criticalAircraft = allAircraft.filter(a => a.healthScore < 50).length;
      avgHealth = allAircraft.length > 0
        ? Math.round(allAircraft.reduce((s, a) => s + a.healthScore, 0) / allAircraft.length)
        : 0;
    } catch {
      // DB unavailable — use mock data
      totalAircraft = MOCK_AIRCRAFT.length;
      healthyAircraft = MOCK_AIRCRAFT.filter(a => a.healthScore >= 80).length;
      warningAircraft = MOCK_AIRCRAFT.filter(a => a.healthScore >= 50 && a.healthScore < 80).length;
      criticalAircraft = MOCK_AIRCRAFT.filter(a => a.healthScore < 50).length;
      avgHealth = Math.round(MOCK_AIRCRAFT.reduce((s, a) => s + a.healthScore, 0) / MOCK_AIRCRAFT.length);
      activeAlerts = MOCK_ALERTS.filter(a => ['OPEN', 'ACKNOWLEDGED'].includes(a.status)).length;
      predictionsTodayCount = MOCK_PREDICTIONS.length;
      maintenanceTasks = MOCK_MAINTENANCE.filter(m => ['PENDING', 'IN_PROGRESS'].includes(m.status)).length;
    }

    const activeSimulations = getAllActiveSimulations().length;

    sendSuccess(res, {
      totalAircraft,
      healthyAircraft,
      warningAircraft,
      criticalAircraft,
      averageFleetHealth: avgHealth,
      activeAlerts,
      predictionsTodayCount,
      maintenanceTasks,
      activeSimulations,
      fleetAvailabilityPercent: totalAircraft > 0
        ? Math.round(((totalAircraft - criticalAircraft) / totalAircraft) * 100 * 10) / 10
        : 100,
    });
  } catch (err) {
    next(err);
  }
}
