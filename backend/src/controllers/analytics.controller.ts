import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { MOCK_ALERTS, MOCK_MAINTENANCE, MOCK_PREDICTIONS } from '../data/mockData';
import { normalizeSubsystemCategory } from '../utils/subsystems';

const SUBSYSTEM_COLORS: Record<string, string> = {
  Engine: '#2563EB',
  'Hydraulic System': '#0EA5E9',
  'Landing Gear': '#F59E0B',
  'Electrical System': '#10B981',
  'Fuel System': '#A855F7',
  Avionics: '#14B8A6',
  Battery: '#F97316',
  'Flight Control System': '#EC4899',
  'Environmental Control System': '#6366F1',
};

export async function getReliabilityAnalytics(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    let maintenanceRecords: any[] = [];
    let predictions: any[] = [];
    let alerts: any[] = [];

    try {
      const [dbMaint, dbPreds, dbAlerts] = await Promise.all([
        withDb(() =>
          prisma.maintenanceRecord.findMany({
            include: { component: { select: { name: true, type: true } } },
          })
        ),
        withDb(() =>
          prisma.prediction.findMany({
            include: { component: { select: { name: true, type: true } } },
          })
        ),
        withDb(() =>
          prisma.alert.findMany({
            include: { component: { select: { name: true, type: true } } },
          })
        ),
      ]);
      maintenanceRecords = dbMaint;
      predictions = dbPreds;
      alerts = dbAlerts;
    } catch {
      maintenanceRecords = [...MOCK_MAINTENANCE];
      predictions = [...MOCK_PREDICTIONS];
      alerts = [...MOCK_ALERTS];
    }

    // Deduplicate work orders by id for exact counts (no double counting)
    const uniqueMaint = Array.from(new Map(maintenanceRecords.map((m) => [m.id, m])).values());
    const statusBreakdown = {
      open: uniqueMaint.filter((m) => m.status === 'PENDING' || m.status === 'DEFERRED').length,
      inProgress: uniqueMaint.filter((m) => m.status === 'IN_PROGRESS').length,
      completed: uniqueMaint.filter((m) => m.status === 'COMPLETED').length,
      cancelled: uniqueMaint.filter((m) => m.status === 'CANCELLED').length,
      total: uniqueMaint.length,
    };

    const totalEstimatedCost = uniqueMaint.reduce((sum, m) => sum + Number(m.estimatedCost || 0), 0);
    const completedCost = uniqueMaint
      .filter((m) => m.status === 'COMPLETED')
      .reduce((sum, m) => sum + Number(m.actualCost ?? m.estimatedCost ?? 0), 0);

    // Subsystem distribution across unique work orders + predictions
    const distCounts = new Map<string, number>();
    for (const m of uniqueMaint) {
      const cat =
        normalizeSubsystemCategory(m.subsystemCategory) ||
        normalizeSubsystemCategory(m.component?.name) ||
        normalizeSubsystemCategory(m.component?.type) ||
        'Other';
      distCounts.set(cat, (distCounts.get(cat) || 0) + 1);
    }
    for (const p of predictions) {
      const cat =
        normalizeSubsystemCategory(p.subsystemCategory) ||
        normalizeSubsystemCategory(p.component?.name) ||
        normalizeSubsystemCategory(p.failureType);
      if (cat) {
        distCounts.set(cat, (distCounts.get(cat) || 0) + 1);
      }
    }

    const subsystemDistribution = Array.from(distCounts.entries()).map(([name, value]) => ({
      name,
      value,
      color: SUBSYSTEM_COLORS[name] || '#64748B',
    }));

    const mitigatedPredictions = predictions.filter(
      (p) => p.maintenanceStatus && p.maintenanceStatus !== 'NO_ACTION'
    ).length;

    sendSuccess(res, {
      workOrders: statusBreakdown,
      totalEstimatedCost,
      completedCost,
      predictionsCount: predictions.length,
      mitigatedPredictions,
      openAlertsCount: alerts.filter((a) => a.status !== 'RESOLVED').length,
      subsystemDistribution,
    });
  } catch (err) {
    next(err);
  }
}
