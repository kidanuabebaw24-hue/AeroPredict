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
    let aircraftRequiringMaintenance: number;
    let avgHealth: number;
    let activeAlerts: number;
    let predictionsTodayCount: number;
    let maintenanceTasks: number;
    let totalWorkOrders: number;
    let openWorkOrders: number;
    let inProgressWorkOrders: number;
    let completedWorkOrders: number;
    let criticalMaintenanceCount: number;
    let latestMaintenanceActivities: any[] = [];

    try {
      const [
        dbTotalAircraft,
        dbActiveAlerts,
        dbPredictionsTodayCount,
        allAircraft,
        allMaint,
      ] = await Promise.all([
        withDb(() => prisma.aircraft.count()),
        withDb(() => prisma.alert.count({ where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] } } })),
        withDb(() => prisma.prediction.count({ where: { createdAt: { gte: today } } })),
        withDb(() => prisma.aircraft.findMany({ select: { id: true, healthScore: true, status: true } })),
        withDb(() =>
          prisma.maintenanceRecord.findMany({
            orderBy: { updatedAt: 'desc' },
            include: {
              aircraft: { select: { registration: true, tailNumber: true, model: true } },
              component: { select: { id: true, name: true, type: true } },
            },
          })
        ),
      ]);

      totalAircraft = dbTotalAircraft;
      activeAlerts = dbActiveAlerts;
      predictionsTodayCount = dbPredictionsTodayCount;
      healthyAircraft = allAircraft.filter(a => a.healthScore >= 80).length;
      warningAircraft = allAircraft.filter(a => a.healthScore >= 50 && a.healthScore < 80).length;
      criticalAircraft = allAircraft.filter(a => a.healthScore < 50).length;
      avgHealth = allAircraft.length > 0
        ? Math.round(allAircraft.reduce((s, a) => s + a.healthScore, 0) / allAircraft.length)
        : 0;

      totalWorkOrders = allMaint.length;
      openWorkOrders = allMaint.filter(m => m.status === 'PENDING' || m.status === 'DEFERRED').length;
      inProgressWorkOrders = allMaint.filter(m => m.status === 'IN_PROGRESS').length;
      completedWorkOrders = allMaint.filter(m => m.status === 'COMPLETED').length;
      maintenanceTasks = openWorkOrders + inProgressWorkOrders;
      criticalMaintenanceCount = allMaint.filter(
        m => m.priority === 'CRITICAL' && m.status !== 'COMPLETED' && m.status !== 'CANCELLED'
      ).length;

      const aircraftWithOpenWork = new Set(
        allMaint.filter(m => m.status === 'PENDING' || m.status === 'IN_PROGRESS').map(m => m.aircraftId)
      );
      aircraftRequiringMaintenance = allAircraft.filter(
        a => a.status === 'MAINTENANCE' || a.status === 'GROUNDED' || a.healthScore < 80 || aircraftWithOpenWork.has(a.id)
      ).length;

      latestMaintenanceActivities = allMaint.slice(0, 6);
    } catch {
      // DB unavailable — use mock data
      totalAircraft = MOCK_AIRCRAFT.length;
      healthyAircraft = MOCK_AIRCRAFT.filter(a => a.healthScore >= 80).length;
      warningAircraft = MOCK_AIRCRAFT.filter(a => a.healthScore >= 50 && a.healthScore < 80).length;
      criticalAircraft = MOCK_AIRCRAFT.filter(a => a.healthScore < 50).length;
      avgHealth = Math.round(MOCK_AIRCRAFT.reduce((s, a) => s + a.healthScore, 0) / MOCK_AIRCRAFT.length);
      activeAlerts = MOCK_ALERTS.filter(a => ['OPEN', 'ACKNOWLEDGED'].includes(a.status)).length;
      predictionsTodayCount = MOCK_PREDICTIONS.length;

      totalWorkOrders = MOCK_MAINTENANCE.length;
      openWorkOrders = MOCK_MAINTENANCE.filter(m => m.status === 'PENDING' || m.status === 'DEFERRED').length;
      inProgressWorkOrders = MOCK_MAINTENANCE.filter(m => m.status === 'IN_PROGRESS').length;
      completedWorkOrders = MOCK_MAINTENANCE.filter(m => m.status === 'COMPLETED').length;
      maintenanceTasks = openWorkOrders + inProgressWorkOrders;
      criticalMaintenanceCount = MOCK_MAINTENANCE.filter(
        m => m.priority === 'CRITICAL' && m.status !== 'COMPLETED' && m.status !== 'CANCELLED'
      ).length;

      const aircraftWithOpenWork = new Set(
        MOCK_MAINTENANCE.filter(m => m.status === 'PENDING' || m.status === 'IN_PROGRESS').map(m => m.aircraftId)
      );
      aircraftRequiringMaintenance = MOCK_AIRCRAFT.filter(
        a => a.status === 'MAINTENANCE' || a.status === 'GROUNDED' || a.healthScore < 80 || aircraftWithOpenWork.has(a.id)
      ).length;
      latestMaintenanceActivities = MOCK_MAINTENANCE.slice(0, 6);
    }

    const activeSimulations = getAllActiveSimulations().length;

    sendSuccess(res, {
      totalAircraft,
      healthyAircraft,
      warningAircraft,
      criticalAircraft,
      aircraftRequiringMaintenance,
      averageFleetHealth: avgHealth,
      activeAlerts,
      predictionsTodayCount,
      maintenanceTasks,
      totalWorkOrders,
      openWorkOrders,
      inProgressWorkOrders,
      completedWorkOrders,
      criticalMaintenanceCount,
      latestMaintenanceActivities,
      activeSimulations,
      fleetAvailabilityPercent: totalAircraft > 0
        ? Math.round(((totalAircraft - criticalAircraft) / totalAircraft) * 100 * 10) / 10
        : 100,
    });
  } catch (err) {
    next(err);
  }
}
