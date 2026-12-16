import { z } from 'zod';

const STATUS_VALUES = [
  'OPEN',
  'PENDING',
  'IN_PROGRESS',
  'COMPLETED',
  'CLOSED',
  'DEFERRED',
  'CANCELLED',
] as const;

export const CreateMaintenanceSchema = z.object({
  aircraftId: z.string().min(1, 'aircraftId is required'),
  componentId: z.string().optional().nullable(),
  subsystemCategory: z.string().min(1).max(100).optional(),
  component: z.string().min(1).max(100).optional(),
  predictionId: z.string().optional().nullable(),
  alertId: z.string().optional().nullable(),
  maintenanceType: z
    .enum(['SCHEDULED', 'UNSCHEDULED', 'PREDICTIVE', 'CORRECTIVE'])
    .optional()
    .default('SCHEDULED'),
  description: z.string().min(2, 'description is required').max(2000),
  recommendedAction: z.string().max(2000).optional().nullable(),
  technician: z.string().max(200).optional().nullable(),
  priority: z
    .enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
    .optional()
    .default('MEDIUM'),
  status: z.enum(STATUS_VALUES).optional().default('PENDING'),
  scheduledDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  estimatedHours: z.coerce.number().min(0).optional().nullable(),
  estimatedCost: z.coerce.number().min(0).optional().nullable(),
  hangarLocation: z.string().max(200).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const UpdateMaintenanceSchema = z.object({
  componentId: z.string().optional().nullable(),
  subsystemCategory: z.string().min(1).max(100).optional(),
  component: z.string().min(1).max(100).optional(),
  predictionId: z.string().optional().nullable(),
  alertId: z.string().optional().nullable(),
  maintenanceType: z
    .enum(['SCHEDULED', 'UNSCHEDULED', 'PREDICTIVE', 'CORRECTIVE'])
    .optional(),
  description: z.string().min(2).max(2000).optional(),
  recommendedAction: z.string().max(2000).optional().nullable(),
  technician: z.string().max(200).optional().nullable(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  status: z.enum(STATUS_VALUES).optional(),
  scheduledDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  completedDate: z.string().optional().nullable(),
  estimatedHours: z.coerce.number().min(0).optional().nullable(),
  actualHours: z.coerce.number().min(0).optional().nullable(),
  estimatedCost: z.coerce.number().min(0).optional().nullable(),
  actualCost: z.coerce.number().min(0).optional().nullable(),
  hangarLocation: z.string().max(200).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  resolveAlert: z.boolean().optional(),
  predictionMaintenanceStatus: z
    .enum([
      'NO_ACTION',
      'WORK_ORDER_CREATED',
      'MAINTENANCE_IN_PROGRESS',
      'INSPECTION_COMPLETED',
      'RESOLVED',
      'CLOSED',
    ])
    .optional(),
});

export type CreateMaintenanceInput = z.infer<typeof CreateMaintenanceSchema>;
export type UpdateMaintenanceInput = z.infer<typeof UpdateMaintenanceSchema>;
