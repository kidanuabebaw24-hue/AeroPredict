import {
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceType,
  PredictionMaintenanceStatus,
  Prisma,
} from '@prisma/client';
import { prisma, withDb } from '../config/prisma';
import { findAircraftById } from '../repositories/aircraft.repository';
import {
  MOCK_AIRCRAFT,
  MOCK_ALERTS,
  MOCK_AUDIT_LOGS,
  MOCK_MAINTENANCE,
  MOCK_NOTIFICATIONS,
  MOCK_PREDICTIONS,
} from '../data/mockData';
import { NotFoundError, ValidationError } from '../utils/errors';
import {
  getComponentSpecForSubsystem,
  normalizeSubsystemCategory,
  subsystemsMatch,
} from '../utils/subsystems';
import { emitSyncEvent } from '../websocket/socket';
import { CreateMaintenanceInput, UpdateMaintenanceInput } from '../validators/maintenance.validator';

export function normalizeWorkOrderStatus(raw?: string | null): MaintenanceStatus {
  const upper = (raw || 'PENDING').trim().toUpperCase();
  if (upper === 'OPEN' || upper === 'ASSIGNED' || upper === 'UPCOMING') return 'PENDING';
  if (upper === 'IN_PROGRESS' || upper === 'IN PROGRESS') return 'IN_PROGRESS';
  if (upper === 'COMPLETED' || upper === 'CLOSED') return 'COMPLETED';
  if (upper === 'DEFERRED') return 'DEFERRED';
  if (upper === 'CANCELLED') return 'CANCELLED';
  return 'PENDING';
}

export function mapWorkOrderStatusToWorkflowStatus(
  status: MaintenanceStatus,
  explicit?: PredictionMaintenanceStatus
): PredictionMaintenanceStatus {
  if (explicit) return explicit;
  switch (status) {
    case 'PENDING':
      return 'WORK_ORDER_CREATED';
    case 'IN_PROGRESS':
      return 'MAINTENANCE_IN_PROGRESS';
    case 'COMPLETED':
      return 'INSPECTION_COMPLETED';
    case 'DEFERRED':
      return 'WORK_ORDER_CREATED';
    case 'CANCELLED':
    default:
      return 'NO_ACTION';
  }
}

export const MAINTENANCE_INCLUDE = {
  aircraft: {
    select: {
      id: true,
      registration: true,
      tailNumber: true,
      name: true,
      model: true,
      airline: true,
      status: true,
      healthScore: true,
      assignedHangar: true,
    },
  },
  component: {
    select: {
      id: true,
      name: true,
      type: true,
      status: true,
      healthScore: true,
    },
  },
  prediction: {
    select: {
      id: true,
      riskScore: true,
      riskLevel: true,
      failureType: true,
      subsystemCategory: true,
      maintenanceStatus: true,
      estimatedRemainingHours: true,
    },
  },
  alert: {
    select: {
      id: true,
      title: true,
      severity: true,
      status: true,
      subsystemCategory: true,
      maintenanceStatus: true,
    },
  },
} satisfies Prisma.MaintenanceRecordInclude;

async function resolveOrCreateDbComponent(
  tx: Prisma.TransactionClient,
  aircraftId: string,
  requestedCategory?: string | null,
  requestedComponentId?: string | null
): Promise<{ componentId: string | null; subsystemCategory: string }> {
  if (requestedComponentId) {
    const existingById = await tx.aircraftComponent.findFirst({
      where: { id: requestedComponentId, aircraftId },
    });
    if (existingById) {
      const cat =
        normalizeSubsystemCategory(requestedCategory) ||
        normalizeSubsystemCategory(existingById.type) ||
        normalizeSubsystemCategory(existingById.name) ||
        existingById.name;
      return { componentId: existingById.id, subsystemCategory: cat };
    }
  }

  const rawCategory = requestedCategory?.trim();
  if (!rawCategory) {
    return { componentId: null, subsystemCategory: 'General Airframe' };
  }

  const spec = getComponentSpecForSubsystem(rawCategory);
  const aircraftComponents = await tx.aircraftComponent.findMany({
    where: { aircraftId },
    orderBy: { name: 'asc' },
  });

  const matched = aircraftComponents.find(
    (c) =>
      c.type.toUpperCase() === spec.componentType ||
      subsystemsMatch(c.name, spec.canonical) ||
      subsystemsMatch(c.type, spec.canonical)
  );

  if (matched) {
    return { componentId: matched.id, subsystemCategory: spec.canonical };
  }

  // Create component for this aircraft if missing (e.g. Flight Control System / Environmental Control System)
  const created = await tx.aircraftComponent.create({
    data: {
      aircraftId,
      name: spec.defaultComponentName,
      type: spec.componentType,
      status: 'NORMAL',
      healthScore: 100,
      installationDate: new Date(),
      partNumber: `${spec.componentType}-PN-100`,
      serialNumber: `${spec.componentType}-${aircraftId.slice(-6)}-${Date.now().toString().slice(-4)}`,
    },
  });

  return { componentId: created.id, subsystemCategory: spec.canonical };
}

async function createDedupNotificationDb(
  tx: Prisma.TransactionClient,
  opts: {
    userId?: string | null;
    title: string;
    message: string;
    type: string;
    dedupKey: string;
    metadata: Record<string, unknown>;
  }
) {
  const recent = await tx.notification.findMany({
    where: { type: opts.type },
    orderBy: { createdAt: 'desc' },
    take: 25,
  });

  const alreadyExists = recent.some((n) => {
    const meta = (n.metadata ?? {}) as Record<string, unknown>;
    return meta.dedupKey === opts.dedupKey;
  });
  if (alreadyExists) return null;

  return tx.notification.create({
    data: {
      userId: opts.userId ?? null,
      title: opts.title,
      message: opts.message,
      type: opts.type,
      isRead: false,
      metadata: { ...opts.metadata, dedupKey: opts.dedupKey } as Prisma.InputJsonValue,
    },
  });
}

function createDedupNotificationMock(opts: {
  title: string;
  message: string;
  type: string;
  dedupKey: string;
  metadata: Record<string, unknown>;
}) {
  const exists = MOCK_NOTIFICATIONS.some((n) => n.metadata?.dedupKey === opts.dedupKey);
  if (exists) return null;
  const created = {
    id: `mock-notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: opts.title,
    message: opts.message,
    type: opts.type,
    isRead: false,
    metadata: { ...opts.metadata, dedupKey: opts.dedupKey },
    createdAt: new Date(),
  };
  MOCK_NOTIFICATIONS.unshift(created);
  return created;
}

export async function createWorkOrderWithSync(
  input: CreateMaintenanceInput,
  actorUserId?: string
) {
  const aircraft = await findAircraftById(input.aircraftId);
  if (!aircraft) throw new NotFoundError('Aircraft');

  const parsedDate =
    (input.scheduledDate || input.dueDate) &&
    !isNaN(new Date((input.scheduledDate || input.dueDate) as string).getTime())
      ? new Date((input.scheduledDate || input.dueDate) as string)
      : new Date(Date.now() + 86400000 * 3);

  const normalizedStatus = normalizeWorkOrderStatus(input.status);
  const taskCode = `WO-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
  const rawCategoryInput = input.subsystemCategory || input.component;

  // ── Database Transaction Path ──
  try {
    const txResult = await withDb(() =>
      prisma.$transaction(async (tx) => {
        // Resolve prediction / alert upfront if provided so subsystem can be inferred if omitted
        let linkedPrediction = input.predictionId
          ? await tx.prediction.findUnique({ where: { id: input.predictionId } })
          : null;
        let linkedAlert = input.alertId
          ? await tx.alert.findUnique({ where: { id: input.alertId } })
          : null;

        const inferredCategory =
          rawCategoryInput ||
          linkedPrediction?.subsystemCategory ||
          normalizeSubsystemCategory(linkedPrediction?.failureType) ||
          linkedAlert?.subsystemCategory ||
          normalizeSubsystemCategory(linkedAlert?.sensorName);

        const resolved = await resolveOrCreateDbComponent(
          tx,
          aircraft.id,
          inferredCategory,
          input.componentId || linkedPrediction?.componentId || linkedAlert?.componentId
        );

        // If predictionId wasn't passed explicitly, check for matching active unlinked prediction on same aircraft + subsystem
        if (!linkedPrediction) {
          const candidates = await tx.prediction.findMany({
            where: {
              aircraftId: aircraft.id,
              maintenanceStatus: 'NO_ACTION',
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
          });
          linkedPrediction =
            candidates.find((p) => {
              const predCat = p.subsystemCategory || normalizeSubsystemCategory(p.failureType);
              return subsystemsMatch(predCat, resolved.subsystemCategory);
            }) ?? null;
        }

        // If alertId wasn't passed explicitly, check for matching open alert on same aircraft + subsystem
        if (!linkedAlert) {
          const openAlerts = await tx.alert.findMany({
            where: {
              aircraftId: aircraft.id,
              status: { in: ['OPEN', 'ACKNOWLEDGED'] },
              maintenanceStatus: 'NO_ACTION',
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
          });
          linkedAlert =
            openAlerts.find((a) => {
              const alertCat = a.subsystemCategory || normalizeSubsystemCategory(a.sensorName);
              return subsystemsMatch(alertCat, resolved.subsystemCategory);
            }) ?? null;
        }

        // Resolve valid technician user ID if actor exists in DB
        let validActorId: string | null = null;
        if (actorUserId) {
          const userExists = await tx.user.findUnique({
            where: { id: actorUserId },
            select: { id: true },
          });
          if (userExists) validActorId = userExists.id;
        }

        const record = await tx.maintenanceRecord.create({
          data: {
            aircraftId: aircraft.id,
            componentId: resolved.componentId,
            subsystemCategory: resolved.subsystemCategory,
            predictionId: linkedPrediction?.id ?? null,
            alertId: linkedAlert?.id ?? null,
            maintenanceType: (input.maintenanceType ||
              (linkedPrediction || linkedAlert ? 'PREDICTIVE' : 'SCHEDULED')) as MaintenanceType,
            description: input.description,
            recommendedAction:
              input.recommendedAction ?? linkedPrediction?.recommendedAction ?? linkedAlert?.message ?? null,
            technician: input.technician || 'Duty Engineer',
            technicianId: validActorId,
            priority: (input.priority || 'MEDIUM') as MaintenancePriority,
            status: normalizedStatus,
            scheduledDate: parsedDate,
            completedDate: normalizedStatus === 'COMPLETED' ? new Date() : null,
            estimatedHours: input.estimatedHours != null ? Number(input.estimatedHours) : 4,
            estimatedCost: input.estimatedCost != null ? Number(input.estimatedCost) : 5000,
            hangarLocation:
              input.hangarLocation || (aircraft as any).assignedHangar || 'Addis Ababa MRO Hangar 1',
            notes: input.notes ?? '',
            taskCode,
          },
          include: MAINTENANCE_INCLUDE,
        });

        // Update Aircraft status if active -> MAINTENANCE (do not overwrite GROUNDED/RETIRED or fake healthScore)
        let updatedAircraft = await tx.aircraft.findUnique({ where: { id: aircraft.id } });
        if (
          updatedAircraft &&
          (normalizedStatus === 'PENDING' || normalizedStatus === 'IN_PROGRESS') &&
          updatedAircraft.status === 'ACTIVE'
        ) {
          updatedAircraft = await tx.aircraft.update({
            where: { id: aircraft.id },
            data: { status: 'MAINTENANCE' },
          });
        }

        // Sync Prediction maintenance workflow status (preserve historical riskScore/RUL/confidence!)
        let updatedPrediction = null;
        if (linkedPrediction) {
          const workflowStatus = mapWorkOrderStatusToWorkflowStatus(normalizedStatus);
          updatedPrediction = await tx.prediction.update({
            where: { id: linkedPrediction.id },
            data: {
              maintenanceStatus: workflowStatus,
              componentId: linkedPrediction.componentId ?? resolved.componentId,
              subsystemCategory: linkedPrediction.subsystemCategory ?? resolved.subsystemCategory,
            },
            include: {
              aircraft: { select: { registration: true, tailNumber: true, model: true } },
              component: { select: { id: true, name: true, type: true } },
              maintenanceRecords: {
                orderBy: { createdAt: 'desc' },
                take: 3,
                select: {
                  id: true,
                  taskCode: true,
                  status: true,
                  priority: true,
                  subsystemCategory: true,
                  technician: true,
                  scheduledDate: true,
                },
              },
            },
          });
        }

        // Sync Alert maintenance status (NEVER auto-resolve simply on work order creation!)
        let updatedAlert = null;
        if (linkedAlert) {
          const workflowStatus = mapWorkOrderStatusToWorkflowStatus(normalizedStatus);
          updatedAlert = await tx.alert.update({
            where: { id: linkedAlert.id },
            data: {
              maintenanceStatus: workflowStatus,
              status: linkedAlert.status === 'OPEN' ? 'ACKNOWLEDGED' : linkedAlert.status,
              componentId: linkedAlert.componentId ?? resolved.componentId,
              subsystemCategory: linkedAlert.subsystemCategory ?? resolved.subsystemCategory,
            },
            include: {
              aircraft: { select: { registration: true, tailNumber: true, model: true } },
              component: { select: { id: true, name: true, type: true } },
              maintenanceRecords: {
                orderBy: { createdAt: 'desc' },
                take: 3,
                select: {
                  id: true,
                  taskCode: true,
                  status: true,
                  priority: true,
                  subsystemCategory: true,
                },
              },
            },
          });
        }

        // Notifications (deduplicated)
        const notifications = [];
        const createdNotif = await createDedupNotificationDb(tx, {
          userId: validActorId,
          title: `Work Order ${record.taskCode} Created`,
          message: `${record.priority} ${resolved.subsystemCategory} work order created for ${record.aircraft.tailNumber} (${record.aircraft.model}).`,
          type: 'MAINTENANCE',
          dedupKey: `wo-created-${record.id}`,
          metadata: {
            workOrderId: record.id,
            taskCode: record.taskCode,
            aircraftId: record.aircraftId,
            subsystemCategory: resolved.subsystemCategory,
            event: 'WORK_ORDER_CREATED',
          },
        });
        if (createdNotif) notifications.push(createdNotif);

        if (record.technician && record.technician !== 'Duty Engineer') {
          const assignNotif = await createDedupNotificationDb(tx, {
            userId: validActorId,
            title: `Work Order ${record.taskCode} Assigned`,
            message: `${record.technician} assigned to ${resolved.subsystemCategory} on ${record.aircraft.tailNumber}.`,
            type: 'MAINTENANCE',
            dedupKey: `wo-assigned-${record.id}-${record.technician}`,
            metadata: {
              workOrderId: record.id,
              taskCode: record.taskCode,
              aircraftId: record.aircraftId,
              technician: record.technician,
              event: 'WORK_ORDER_ASSIGNED',
            },
          });
          if (assignNotif) notifications.push(assignNotif);
        }

        // Audit Log
        const auditLog = await tx.auditLog.create({
          data: {
            userId: validActorId,
            action: 'CREATE_WORK_ORDER',
            resource: 'maintenance_record',
            resourceId: record.id,
            details: {
              taskCode: record.taskCode,
              aircraftId: record.aircraftId,
              tailNumber: record.aircraft.tailNumber,
              componentId: record.componentId,
              subsystemCategory: resolved.subsystemCategory,
              priority: record.priority,
              status: record.status,
              predictionId: record.predictionId,
              alertId: record.alertId,
            } as Prisma.InputJsonValue,
          },
        });

        return {
          record,
          updatedAircraft,
          updatedPrediction,
          updatedAlert,
          notifications,
          auditLog,
        };
      })
    );

    emitSyncBundle('created', txResult);
    return txResult.record;
  } catch (err: any) {
    if (err instanceof ValidationError || err instanceof NotFoundError) {
      throw err;
    }

    // ── Simulation / Offline Fallback Path ──
    let linkedPrediction = input.predictionId
      ? MOCK_PREDICTIONS.find((p) => p.id === input.predictionId)
      : null;
    let linkedAlert = input.alertId
      ? MOCK_ALERTS.find((a) => a.id === input.alertId)
      : null;

    const inferredCategory =
      rawCategoryInput ||
      linkedPrediction?.subsystemCategory ||
      normalizeSubsystemCategory(linkedPrediction?.failureType) ||
      linkedAlert?.subsystemCategory ||
      normalizeSubsystemCategory(linkedAlert?.sensorName) ||
      'General Airframe';

    const spec = getComponentSpecForSubsystem(inferredCategory);
    const acComponents = ((aircraft as any).components || []) as any[];
    const matchedComp =
      acComponents.find(
        (c) =>
          (input.componentId && c.id === input.componentId) ||
          c.type?.toUpperCase() === spec.componentType ||
          subsystemsMatch(c.name, spec.canonical)
      ) || {
        id: input.componentId || `comp-${spec.componentType.toLowerCase()}-${aircraft.id}`,
        name: spec.defaultComponentName,
        type: spec.componentType,
      };

    if (!linkedPrediction) {
      linkedPrediction =
        MOCK_PREDICTIONS.find(
          (p) =>
            p.aircraftId === aircraft.id &&
            p.maintenanceStatus === 'NO_ACTION' &&
            subsystemsMatch(p.subsystemCategory || p.failureType, spec.canonical)
        ) ?? null;
    }

    if (!linkedAlert) {
      linkedAlert =
        MOCK_ALERTS.find(
          (a) =>
            a.aircraftId === aircraft.id &&
            ['OPEN', 'ACKNOWLEDGED'].includes(a.status) &&
            subsystemsMatch(a.subsystemCategory || a.sensorName, spec.canonical)
        ) ?? null;
    }

    const mockRecord: any = {
      id: `mock-wo-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      aircraftId: aircraft.id,
      componentId: matchedComp.id,
      subsystemCategory: spec.canonical,
      predictionId: linkedPrediction?.id ?? null,
      alertId: linkedAlert?.id ?? null,
      maintenanceType: input.maintenanceType ?? (linkedPrediction || linkedAlert ? 'PREDICTIVE' : 'SCHEDULED'),
      description: input.description,
      recommendedAction: input.recommendedAction ?? linkedPrediction?.recommendedAction ?? null,
      technician: input.technician || 'Duty Engineer',
      priority: input.priority || 'MEDIUM',
      scheduledDate: parsedDate.toISOString(),
      completedDate: normalizedStatus === 'COMPLETED' ? new Date().toISOString() : null,
      estimatedHours: input.estimatedHours != null ? Number(input.estimatedHours) : 4,
      estimatedCost: input.estimatedCost != null ? Number(input.estimatedCost) : 5000,
      hangarLocation: input.hangarLocation || (aircraft as any).assignedHangar || 'Addis Ababa MRO Hangar 1',
      notes: input.notes ?? '',
      taskCode,
      status: normalizedStatus,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      aircraft: {
        id: aircraft.id,
        registration: aircraft.registration,
        tailNumber: (aircraft as any).tailNumber,
        model: aircraft.model,
        airline: aircraft.airline,
        status: aircraft.status,
      },
      component: {
        id: matchedComp.id,
        name: matchedComp.name,
        type: matchedComp.type,
      },
      prediction: linkedPrediction
        ? {
            id: linkedPrediction.id,
            riskScore: linkedPrediction.riskScore,
            riskLevel: linkedPrediction.riskLevel,
            failureType: linkedPrediction.failureType,
            subsystemCategory: spec.canonical,
            maintenanceStatus: mapWorkOrderStatusToWorkflowStatus(normalizedStatus),
          }
        : null,
      alert: linkedAlert
        ? {
            id: linkedAlert.id,
            title: linkedAlert.title,
            severity: linkedAlert.severity,
            status: linkedAlert.status,
            subsystemCategory: spec.canonical,
            maintenanceStatus: mapWorkOrderStatusToWorkflowStatus(normalizedStatus),
          }
        : null,
    };

    MOCK_MAINTENANCE.unshift(mockRecord);

    const mockAc = MOCK_AIRCRAFT.find((a) => a.id === aircraft.id);
    if (mockAc && (normalizedStatus === 'PENDING' || normalizedStatus === 'IN_PROGRESS') && mockAc.status === 'ACTIVE') {
      mockAc.status = 'MAINTENANCE';
    }

    if (linkedPrediction) {
      linkedPrediction.maintenanceStatus = mapWorkOrderStatusToWorkflowStatus(normalizedStatus);
      linkedPrediction.subsystemCategory = linkedPrediction.subsystemCategory || spec.canonical;
      linkedPrediction.maintenanceRecords = [
        { id: mockRecord.id, taskCode: mockRecord.taskCode, status: mockRecord.status, priority: mockRecord.priority, subsystemCategory: spec.canonical },
        ...(linkedPrediction.maintenanceRecords || []),
      ];
    }

    if (linkedAlert) {
      linkedAlert.maintenanceStatus = mapWorkOrderStatusToWorkflowStatus(normalizedStatus);
      if (linkedAlert.status === 'OPEN') linkedAlert.status = 'ACKNOWLEDGED';
      linkedAlert.maintenanceRecords = [
        { id: mockRecord.id, taskCode: mockRecord.taskCode, status: mockRecord.status, priority: mockRecord.priority, subsystemCategory: spec.canonical },
        ...(linkedAlert.maintenanceRecords || []),
      ];
    }

    const notif = createDedupNotificationMock({
      title: `Work Order ${mockRecord.taskCode} Created`,
      message: `${mockRecord.priority} ${spec.canonical} work order created for ${mockRecord.aircraft.tailNumber}.`,
      type: 'MAINTENANCE',
      dedupKey: `wo-created-${mockRecord.id}`,
      metadata: {
        workOrderId: mockRecord.id,
        taskCode: mockRecord.taskCode,
        aircraftId: aircraft.id,
        subsystemCategory: spec.canonical,
        event: 'WORK_ORDER_CREATED',
      },
    });

    const auditLog = {
      id: `mock-audit-${Date.now()}`,
      action: 'CREATE_WORK_ORDER',
      resource: 'maintenance_record',
      resourceId: mockRecord.id,
      details: {
        taskCode: mockRecord.taskCode,
        aircraftId: aircraft.id,
        subsystemCategory: spec.canonical,
        priority: mockRecord.priority,
        status: mockRecord.status,
      },
      createdAt: new Date(),
    };
    MOCK_AUDIT_LOGS.unshift(auditLog);

    emitSyncBundle('created', {
      record: mockRecord,
      updatedAircraft: mockAc || aircraft,
      updatedPrediction: linkedPrediction,
      updatedAlert: linkedAlert,
      notifications: notif ? [notif] : [],
      auditLog,
    });

    return mockRecord;
  }
}

export async function updateWorkOrderWithSync(
  id: string,
  updates: UpdateMaintenanceInput,
  actorUserId?: string
) {
  const rawCategoryInput = updates.subsystemCategory || updates.component;
  const nextStatus = updates.status ? normalizeWorkOrderStatus(updates.status) : undefined;

  try {
    const txResult = await withDb(() =>
      prisma.$transaction(async (tx) => {
        const existing = await tx.maintenanceRecord.findFirst({
          where: { OR: [{ id }, { taskCode: id }] },
          include: MAINTENANCE_INCLUDE,
        });
        if (!existing) throw new NotFoundError('Maintenance record');

        let resolvedComponentId = existing.componentId;
        let resolvedSubsystemCategory =
          existing.subsystemCategory ||
          normalizeSubsystemCategory(existing.component?.name) ||
          normalizeSubsystemCategory(existing.component?.type) ||
          'Engine';

        if (rawCategoryInput || updates.componentId) {
          const resolved = await resolveOrCreateDbComponent(
            tx,
            existing.aircraftId,
            rawCategoryInput ?? resolvedSubsystemCategory,
            updates.componentId
          );
          resolvedComponentId = resolved.componentId;
          resolvedSubsystemCategory = resolved.subsystemCategory;
        }

        const effectiveStatus = nextStatus ?? existing.status;
        const statusChanged = Boolean(nextStatus && nextStatus !== existing.status);
        const priorityChanged = Boolean(updates.priority && updates.priority !== existing.priority);
        const techChanged = Boolean(updates.technician && updates.technician !== existing.technician);

        const parsedScheduledDate =
          updates.scheduledDate || updates.dueDate
            ? new Date((updates.scheduledDate || updates.dueDate) as string)
            : undefined;
        const parsedCompletedDate = updates.completedDate
          ? new Date(updates.completedDate)
          : effectiveStatus === 'COMPLETED' && !existing.completedDate
          ? new Date()
          : undefined;

        const updatedRecord = await tx.maintenanceRecord.update({
          where: { id: existing.id },
          data: {
            componentId: resolvedComponentId,
            subsystemCategory: resolvedSubsystemCategory,
            predictionId: updates.predictionId !== undefined ? updates.predictionId : existing.predictionId,
            alertId: updates.alertId !== undefined ? updates.alertId : existing.alertId,
            maintenanceType: updates.maintenanceType as MaintenanceType | undefined,
            description: updates.description,
            recommendedAction: updates.recommendedAction,
            technician: updates.technician,
            priority: updates.priority as MaintenancePriority | undefined,
            status: nextStatus,
            scheduledDate: parsedScheduledDate,
            completedDate: parsedCompletedDate,
            estimatedHours: updates.estimatedHours != null ? Number(updates.estimatedHours) : undefined,
            actualHours: updates.actualHours != null ? Number(updates.actualHours) : undefined,
            estimatedCost: updates.estimatedCost != null ? Number(updates.estimatedCost) : undefined,
            actualCost: updates.actualCost != null ? Number(updates.actualCost) : undefined,
            hangarLocation: updates.hangarLocation,
            notes: updates.notes,
          },
          include: MAINTENANCE_INCLUDE,
        });

        // Sync Aircraft status based on active work orders
        let updatedAircraft = await tx.aircraft.findUnique({ where: { id: existing.aircraftId } });
        if (updatedAircraft) {
          if ((effectiveStatus === 'PENDING' || effectiveStatus === 'IN_PROGRESS') && updatedAircraft.status === 'ACTIVE') {
            updatedAircraft = await tx.aircraft.update({
              where: { id: existing.aircraftId },
              data: { status: 'MAINTENANCE' },
            });
          } else if (effectiveStatus === 'COMPLETED' || effectiveStatus === 'CANCELLED') {
            const activeCount = await tx.maintenanceRecord.count({
              where: {
                aircraftId: existing.aircraftId,
                status: { in: ['PENDING', 'IN_PROGRESS'] },
              },
            });
            if (activeCount === 0 && updatedAircraft.status === 'MAINTENANCE') {
              updatedAircraft = await tx.aircraft.update({
                where: { id: existing.aircraftId },
                data: { status: 'ACTIVE' },
              });
            }
          }
        }

        // Sync Prediction maintenance status
        let updatedPrediction = null;
        if (updatedRecord.predictionId) {
          const workflowStatus = mapWorkOrderStatusToWorkflowStatus(
            effectiveStatus,
            updates.predictionMaintenanceStatus as PredictionMaintenanceStatus | undefined
          );
          updatedPrediction = await tx.prediction.update({
            where: { id: updatedRecord.predictionId },
            data: {
              maintenanceStatus: workflowStatus,
              subsystemCategory: resolvedSubsystemCategory,
            },
            include: {
              aircraft: { select: { registration: true, tailNumber: true, model: true } },
              component: { select: { id: true, name: true, type: true } },
              maintenanceRecords: {
                orderBy: { createdAt: 'desc' },
                take: 3,
                select: {
                  id: true,
                  taskCode: true,
                  status: true,
                  priority: true,
                  subsystemCategory: true,
                  technician: true,
                  scheduledDate: true,
                },
              },
            },
          });
        }

        // Sync Alert maintenance status (only resolve if resolveAlert === true)
        let updatedAlert = null;
        if (updatedRecord.alertId) {
          const workflowStatus = mapWorkOrderStatusToWorkflowStatus(effectiveStatus);
          updatedAlert = await tx.alert.update({
            where: { id: updatedRecord.alertId },
            data: {
              maintenanceStatus: workflowStatus,
              ...(updates.resolveAlert === true ? { status: 'RESOLVED', resolvedAt: new Date() } : {}),
            },
            include: {
              aircraft: { select: { registration: true, tailNumber: true, model: true } },
              component: { select: { id: true, name: true, type: true } },
              maintenanceRecords: {
                orderBy: { createdAt: 'desc' },
                take: 3,
                select: {
                  id: true,
                  taskCode: true,
                  status: true,
                  priority: true,
                  subsystemCategory: true,
                },
              },
            },
          });
        }

        let validActorId: string | null = null;
        if (actorUserId) {
          const u = await tx.user.findUnique({ where: { id: actorUserId }, select: { id: true } });
          if (u) validActorId = u.id;
        }

        const notifications = [];
        if (statusChanged) {
          const n = await createDedupNotificationDb(tx, {
            userId: validActorId,
            title:
              effectiveStatus === 'COMPLETED'
                ? `Work Order ${updatedRecord.taskCode} Completed`
                : `Work Order ${updatedRecord.taskCode} Status Updated`,
            message: `${resolvedSubsystemCategory} on ${updatedRecord.aircraft.tailNumber} transitioned to ${effectiveStatus}.`,
            type: 'MAINTENANCE',
            dedupKey: `wo-status-${updatedRecord.id}-${effectiveStatus}-${updatedRecord.updatedAt.getTime()}`,
            metadata: {
              workOrderId: updatedRecord.id,
              taskCode: updatedRecord.taskCode,
              aircraftId: updatedRecord.aircraftId,
              status: effectiveStatus,
              event: effectiveStatus === 'COMPLETED' ? 'WORK_ORDER_COMPLETED' : 'STATUS_CHANGED',
            },
          });
          if (n) notifications.push(n);
        }

        if (priorityChanged) {
          const n = await createDedupNotificationDb(tx, {
            userId: validActorId,
            title: `Work Order ${updatedRecord.taskCode} Priority Updated`,
            message: `Priority changed to ${updatedRecord.priority} for ${resolvedSubsystemCategory} on ${updatedRecord.aircraft.tailNumber}.`,
            type: 'MAINTENANCE',
            dedupKey: `wo-priority-${updatedRecord.id}-${updatedRecord.priority}-${updatedRecord.updatedAt.getTime()}`,
            metadata: {
              workOrderId: updatedRecord.id,
              taskCode: updatedRecord.taskCode,
              priority: updatedRecord.priority,
              event: 'PRIORITY_CHANGED',
            },
          });
          if (n) notifications.push(n);
        }

        if (techChanged && updatedRecord.technician) {
          const n = await createDedupNotificationDb(tx, {
            userId: validActorId,
            title: `Work Order ${updatedRecord.taskCode} Reassigned`,
            message: `${updatedRecord.technician} assigned to ${resolvedSubsystemCategory} on ${updatedRecord.aircraft.tailNumber}.`,
            type: 'MAINTENANCE',
            dedupKey: `wo-tech-${updatedRecord.id}-${updatedRecord.technician}-${updatedRecord.updatedAt.getTime()}`,
            metadata: {
              workOrderId: updatedRecord.id,
              taskCode: updatedRecord.taskCode,
              technician: updatedRecord.technician,
              event: 'WORK_ORDER_ASSIGNED',
            },
          });
          if (n) notifications.push(n);
        }

        const auditLog = await tx.auditLog.create({
          data: {
            userId: validActorId,
            action: statusChanged ? 'UPDATE_WORK_ORDER_STATUS' : 'UPDATE_WORK_ORDER',
            resource: 'maintenance_record',
            resourceId: updatedRecord.id,
            details: {
              taskCode: updatedRecord.taskCode,
              aircraftId: updatedRecord.aircraftId,
              previousStatus: existing.status,
              newStatus: effectiveStatus,
              previousSubsystem: existing.subsystemCategory,
              newSubsystem: resolvedSubsystemCategory,
              priority: updatedRecord.priority,
              technician: updatedRecord.technician,
            } as Prisma.InputJsonValue,
          },
        });

        return {
          record: updatedRecord,
          previousStatus: existing.status,
          statusChanged,
          updatedAircraft,
          updatedPrediction,
          updatedAlert,
          notifications,
          auditLog,
        };
      })
    );

    emitSyncBundle(txResult.statusChanged ? 'statusChanged' : 'updated', txResult);
    return txResult.record;
  } catch (err: any) {
    if (err instanceof NotFoundError || err instanceof ValidationError) {
      throw err;
    }

    // ── Offline / Mock Fallback ──
    const idx = MOCK_MAINTENANCE.findIndex((m) => m.id === id || m.taskCode === id);
    if (idx === -1) throw new NotFoundError('Maintenance record');

    const existing = MOCK_MAINTENANCE[idx];
    const previousStatus = existing.status;
    const effectiveStatus = nextStatus ?? existing.status;
    const statusChanged = Boolean(nextStatus && nextStatus !== previousStatus);

    let nextSubsystem = existing.subsystemCategory || normalizeSubsystemCategory(existing.component?.name) || 'Engine';
    let nextComponent = existing.component;
    if (rawCategoryInput) {
      const spec = getComponentSpecForSubsystem(rawCategoryInput);
      nextSubsystem = spec.canonical;
      nextComponent = { id: `comp-${spec.componentType.toLowerCase()}`, name: spec.defaultComponentName, type: spec.componentType };
    }

    const updated = {
      ...existing,
      ...updates,
      subsystemCategory: nextSubsystem,
      component: nextComponent,
      componentId: nextComponent?.id ?? existing.componentId,
      status: effectiveStatus,
      completedDate:
        effectiveStatus === 'COMPLETED' && !existing.completedDate
          ? new Date().toISOString()
          : existing.completedDate,
      updatedAt: new Date().toISOString(),
    };
    MOCK_MAINTENANCE[idx] = updated;

    let linkedPrediction = updated.predictionId
      ? MOCK_PREDICTIONS.find((p) => p.id === updated.predictionId)
      : null;
    if (linkedPrediction) {
      linkedPrediction.maintenanceStatus = mapWorkOrderStatusToWorkflowStatus(
        effectiveStatus,
        updates.predictionMaintenanceStatus as PredictionMaintenanceStatus | undefined
      );
      linkedPrediction.subsystemCategory = nextSubsystem;
    }

    let linkedAlert = updated.alertId
      ? MOCK_ALERTS.find((a) => a.id === updated.alertId)
      : null;
    if (linkedAlert) {
      linkedAlert.maintenanceStatus = mapWorkOrderStatusToWorkflowStatus(effectiveStatus);
      if (updates.resolveAlert === true) {
        linkedAlert.status = 'RESOLVED';
        linkedAlert.resolvedAt = new Date();
      }
    }

    const notif = statusChanged
      ? createDedupNotificationMock({
          title: `Work Order ${updated.taskCode} Status Updated`,
          message: `${nextSubsystem} updated to ${effectiveStatus}.`,
          type: 'MAINTENANCE',
          dedupKey: `wo-status-${updated.id}-${effectiveStatus}-${Date.now()}`,
          metadata: { workOrderId: updated.id, taskCode: updated.taskCode, status: effectiveStatus },
        })
      : null;

    const auditLog = {
      id: `mock-audit-${Date.now()}`,
      action: statusChanged ? 'UPDATE_WORK_ORDER_STATUS' : 'UPDATE_WORK_ORDER',
      resource: 'maintenance_record',
      resourceId: updated.id,
      details: { taskCode: updated.taskCode, previousStatus, newStatus: effectiveStatus, subsystemCategory: nextSubsystem },
      createdAt: new Date(),
    };
    MOCK_AUDIT_LOGS.unshift(auditLog);

    emitSyncBundle(statusChanged ? 'statusChanged' : 'updated', {
      record: updated,
      previousStatus,
      updatedAircraft: MOCK_AIRCRAFT.find((a) => a.id === updated.aircraftId),
      updatedPrediction: linkedPrediction,
      updatedAlert: linkedAlert,
      notifications: notif ? [notif] : [],
      auditLog,
    });

    return updated;
  }
}

function emitSyncBundle(
  kind: 'created' | 'updated' | 'statusChanged',
  bundle: {
    record: any;
    previousStatus?: string;
    updatedAircraft?: any;
    updatedPrediction?: any;
    updatedAlert?: any;
    notifications?: any[];
    auditLog?: any;
  }
) {
  const aircraftId = bundle.record?.aircraftId;

  if (kind === 'created') {
    emitSyncEvent('workorder:created', bundle.record, aircraftId);
  } else if (kind === 'statusChanged') {
    emitSyncEvent(
      'workorder:statusChanged',
      { workOrder: bundle.record, previousStatus: bundle.previousStatus, status: bundle.record.status },
      aircraftId
    );
    emitSyncEvent('workorder:updated', bundle.record, aircraftId);
  } else {
    emitSyncEvent('workorder:updated', bundle.record, aircraftId);
  }

  emitSyncEvent('maintenance:updated', { workOrder: bundle.record, kind }, aircraftId);

  if (bundle.updatedAircraft) {
    emitSyncEvent('aircraft:maintenanceUpdated', bundle.updatedAircraft, aircraftId);
  }

  if (bundle.updatedPrediction) {
    emitSyncEvent('prediction:maintenanceUpdated', bundle.updatedPrediction, aircraftId);
  }

  if (bundle.updatedAlert) {
    emitSyncEvent('alert:updated', bundle.updatedAlert, aircraftId);
  }

  if (bundle.notifications && bundle.notifications.length > 0) {
    for (const notif of bundle.notifications) {
      emitSyncEvent('notification:created', notif, aircraftId);
    }
  }

  emitSyncEvent('dashboard:updated', {
    reason: `workorder:${kind}`,
    aircraftId,
    workOrderId: bundle.record?.id,
    timestamp: new Date().toISOString(),
  });
}
