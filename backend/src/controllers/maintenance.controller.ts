import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { MOCK_MAINTENANCE } from '../data/mockData';
import {
  createWorkOrderWithSync,
  MAINTENANCE_INCLUDE,
  normalizeWorkOrderStatus,
  updateWorkOrderWithSync,
} from '../services/maintenanceSyncService';
import { subsystemsMatch } from '../utils/subsystems';
import { AuthenticatedRequest } from '../types';

export async function listMaintenance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      aircraftId,
      status,
      priority,
      subsystemCategory,
      subsystem,
      search,
      sortBy = 'scheduledDate',
      sortOrder = 'desc',
      limit = '100',
    } = req.query as Record<string, string>;

    const targetSubsystem = subsystemCategory || subsystem;
    const mappedStatus = status ? normalizeWorkOrderStatus(status) : undefined;
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';
    const orderByMap: Record<string, any> = {
      scheduledDate: { scheduledDate: orderDirection },
      createdAt: { createdAt: orderDirection },
      priority: { priority: orderDirection },
      status: { status: orderDirection },
      subsystemCategory: { subsystemCategory: orderDirection },
    };
    const orderBy = orderByMap[sortBy] || { createdAt: 'desc' };

    try {
      const records = await withDb(() =>
        prisma.maintenanceRecord.findMany({
          where: {
            ...(aircraftId && { aircraftId }),
            ...(mappedStatus && { status: mappedStatus }),
            ...(priority && { priority: priority.toUpperCase() as never }),
            ...(search && {
              OR: [
                { taskCode: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
                { technician: { contains: search, mode: 'insensitive' } },
                { subsystemCategory: { contains: search, mode: 'insensitive' } },
              ],
            }),
          },
          orderBy,
          take: parseInt(limit, 10) || 100,
          include: MAINTENANCE_INCLUDE,
        })
      );

      const finalRecords = targetSubsystem
        ? records.filter((r) =>
            subsystemsMatch(r.subsystemCategory || r.component?.name || r.component?.type, targetSubsystem)
          )
        : records;

      sendSuccess(res, finalRecords);
    } catch {
      let filtered = [...MOCK_MAINTENANCE] as any[];
      if (aircraftId) filtered = filtered.filter((m) => m.aircraftId === aircraftId);
      if (mappedStatus) filtered = filtered.filter((m) => m.status === mappedStatus);
      if (priority) filtered = filtered.filter((m) => m.priority === priority.toUpperCase());
      if (targetSubsystem) {
        filtered = filtered.filter((m) =>
          subsystemsMatch(m.subsystemCategory || m.component?.name || m.component?.type, targetSubsystem)
        );
      }
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(
          (m) =>
            m.taskCode?.toLowerCase().includes(q) ||
            m.description?.toLowerCase().includes(q) ||
            m.technician?.toLowerCase().includes(q) ||
            m.subsystemCategory?.toLowerCase().includes(q)
        );
      }
      sendSuccess(res, filtered.slice(0, parseInt(limit, 10) || 100));
    }
  } catch (err) {
    next(err);
  }
}

export async function getMaintenanceById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const record = await withDb(() =>
        prisma.maintenanceRecord.findFirst({
          where: { OR: [{ id: req.params.id }, { taskCode: req.params.id }] },
          include: MAINTENANCE_INCLUDE,
        })
      );
      if (!record) throw new NotFoundError('Maintenance record');
      sendSuccess(res, record);
    } catch (dbErr: any) {
      if (dbErr instanceof NotFoundError) throw dbErr;
      const mock = MOCK_MAINTENANCE.find(
        (m) => m.id === req.params.id || m.taskCode === req.params.id
      );
      if (!mock) throw new NotFoundError('Maintenance record');
      sendSuccess(res, mock);
    }
  } catch (err) {
    next(err);
  }
}

export async function createMaintenance(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const record = await createWorkOrderWithSync(req.body, req.user?.sub);
    sendSuccess(res, record, 'Work order created and synchronized', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateMaintenance(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const updated = await updateWorkOrderWithSync(req.params.id, req.body, req.user?.sub);
    sendSuccess(res, updated, 'Work order updated and synchronized');
  } catch (err) {
    next(err);
  }
}

export async function updateMaintenanceStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status, resolveAlert, notes, actualHours, actualCost, predictionMaintenanceStatus } = req.body;
    const updated = await updateWorkOrderWithSync(
      req.params.id,
      { status, resolveAlert, notes, actualHours, actualCost, predictionMaintenanceStatus },
      req.user?.sub
    );
    sendSuccess(res, updated, 'Work order status synchronized');
  } catch (err) {
    next(err);
  }
}
