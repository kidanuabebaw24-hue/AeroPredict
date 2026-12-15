import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { findAircraftById } from '../repositories/aircraft.repository';
import { NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { MOCK_MAINTENANCE } from '../data/mockData';

export async function listMaintenance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId, status, priority, limit = '50' } = req.query as Record<string, string>;
    try {
      const records = await withDb(() => prisma.maintenanceRecord.findMany({
        where: {
          ...(aircraftId && { aircraftId }),
          ...(status && { status: status as never }),
          ...(priority && { priority: priority as never }),
        },
        orderBy: { scheduledDate: 'asc' },
        take: parseInt(limit),
        include: {
          aircraft: { select: { registration: true, tailNumber: true, model: true } },
          component: { select: { name: true, type: true } },
        },
      }));
      sendSuccess(res, records);
    } catch {
      let filtered = [...MOCK_MAINTENANCE] as any[];
      if (aircraftId) filtered = filtered.filter(m => m.aircraftId === aircraftId);
      if (status) filtered = filtered.filter(m => m.status === status.toUpperCase());
      sendSuccess(res, filtered.slice(0, parseInt(limit)));
    }
  } catch (err) {
    next(err);
  }
}

export async function getMaintenanceById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const record = await withDb(() => prisma.maintenanceRecord.findUnique({
        where: { id: req.params.id },
        include: {
          aircraft: { select: { registration: true, tailNumber: true, model: true } },
          component: true,
        },
      }));
      if (!record) throw new NotFoundError('Maintenance record');
      sendSuccess(res, record);
    } catch (dbErr: any) {
      if (dbErr instanceof NotFoundError) throw dbErr;
      const mock = MOCK_MAINTENANCE.find(m => m.id === req.params.id);
      if (!mock) throw new NotFoundError('Maintenance record');
      sendSuccess(res, mock);
    }
  } catch (err) {
    next(err);
  }
}

export async function createMaintenance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId, componentId, maintenanceType, description, technician, priority, scheduledDate, estimatedHours, estimatedCost, hangarLocation, notes } = req.body;

    const aircraft = await findAircraftById(aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    const taskCode = `WO-${Date.now()}`;
    const parsedDate = scheduledDate && !isNaN(new Date(scheduledDate).getTime())
      ? new Date(scheduledDate)
      : new Date(Date.now() + 86400000 * 3);

    try {
      const record = await withDb(() => prisma.maintenanceRecord.create({
        data: {
          aircraftId: aircraft.id,
          componentId,
          maintenanceType,
          description,
          technician: technician ?? 'Duty Engineer',
          priority: priority ?? 'MEDIUM',
          scheduledDate: parsedDate,
          estimatedHours: estimatedHours ? Number(estimatedHours) : 4,
          estimatedCost: estimatedCost ? Number(estimatedCost) : 5000,
          hangarLocation: hangarLocation ?? 'Addis Ababa MRO Hangar 1',
          notes: notes ?? '',
          taskCode,
          status: 'PENDING',
        },
      }));
      sendSuccess(res, record, 'Maintenance record created', 201);
    } catch {
      // Simulation mode fallback
      const mockRecord = {
        id: `mock-wo-${Date.now()}`,
        aircraftId: aircraft.id,
        componentId: componentId ?? null,
        maintenanceType: maintenanceType ?? 'SCHEDULED',
        description: description ?? 'Routine Inspection',
        technician: technician ?? 'Duty Engineer',
        priority: priority ?? 'MEDIUM',
        scheduledDate: parsedDate.toISOString(),
        estimatedHours: estimatedHours ? Number(estimatedHours) : 4,
        estimatedCost: estimatedCost ? Number(estimatedCost) : 5000,
        hangarLocation: hangarLocation ?? 'Addis Ababa MRO Hangar 1',
        notes: notes ?? '',
        taskCode,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      sendSuccess(res, mockRecord, 'Maintenance record created (simulation mode)', 201);
    }
  } catch (err) {
    next(err);
  }
}

export async function updateMaintenance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const record = await withDb(() => prisma.maintenanceRecord.findUnique({ where: { id: req.params.id } }));
      if (!record) throw new NotFoundError('Maintenance record');

      const updated = await withDb(() => prisma.maintenanceRecord.update({
        where: { id: req.params.id },
        data: {
          ...req.body,
          scheduledDate: req.body.scheduledDate ? new Date(req.body.scheduledDate) : undefined,
          completedDate: req.body.completedDate ? new Date(req.body.completedDate) : undefined,
        },
      }));
      sendSuccess(res, updated);
    } catch (dbErr: any) {
      if (dbErr instanceof NotFoundError) throw dbErr;
      const mock = MOCK_MAINTENANCE.find(m => m.id === req.params.id);
      sendSuccess(res, { ...(mock ?? {}), ...req.body });
    }
  } catch (err) {
    next(err);
  }
}
