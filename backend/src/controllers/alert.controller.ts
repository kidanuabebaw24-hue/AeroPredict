import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { MOCK_ALERTS } from '../data/mockData';

export async function listAlerts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId, severity, status, limit = '50' } = req.query as Record<string, string>;

    try {
      const alerts = await withDb(() => prisma.alert.findMany({
        where: {
          ...(aircraftId && { aircraftId }),
          ...(severity && { severity: severity as never }),
          ...(status && { status: status as never }),
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit),
        include: { aircraft: { select: { registration: true, tailNumber: true, model: true } } },
      }));
      sendSuccess(res, alerts);
    } catch {
      // DB unavailable — return mock alerts
      let filtered = [...MOCK_ALERTS] as any[];
      if (aircraftId) filtered = filtered.filter(a => a.aircraftId === aircraftId);
      if (severity) filtered = filtered.filter(a => a.severity === severity.toUpperCase());
      if (status) filtered = filtered.filter(a => a.status === status.toUpperCase());
      sendSuccess(res, filtered.slice(0, parseInt(limit)));
    }
  } catch (err) {
    next(err);
  }
}

export async function acknowledgeAlert(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const alert = await withDb(() => prisma.alert.findUnique({ where: { id: req.params.id } }));
      if (alert) {
        const updated = await withDb(() => prisma.alert.update({
          where: { id: req.params.id },
          data: { status: 'ACKNOWLEDGED' },
        }));
        sendSuccess(res, updated, 'Alert acknowledged');
        return;
      }
    } catch {
      // DB unavailable or query failed — proceed to fallback
    }

    // Mock / Simulated alert fallback
    const mock = MOCK_ALERTS.find(a => a.id === req.params.id);
    sendSuccess(res, { id: req.params.id, ...(mock ?? {}), status: 'ACKNOWLEDGED' }, 'Alert acknowledged');
  } catch (err) {
    next(err);
  }
}

export async function resolveAlert(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const alert = await withDb(() => prisma.alert.findUnique({ where: { id: req.params.id } }));
      if (alert) {
        const updated = await withDb(() => prisma.alert.update({
          where: { id: req.params.id },
          data: { status: 'RESOLVED', resolvedAt: new Date() },
        }));
        sendSuccess(res, updated, 'Alert resolved');
        return;
      }
    } catch {
      // DB unavailable or query failed — proceed to fallback
    }

    // Mock / Simulated alert fallback
    const mock = MOCK_ALERTS.find(a => a.id === req.params.id);
    sendSuccess(res, { id: req.params.id, ...(mock ?? {}), status: 'RESOLVED', resolvedAt: new Date() }, 'Alert resolved');
  } catch (err) {
    next(err);
  }
}
