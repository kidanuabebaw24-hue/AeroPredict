import { z } from 'zod';

export const CreateAircraftSchema = z.object({
  registration: z.string().min(3).max(20),
  tailNumber: z.string().min(3).max(20),
  name: z.string().max(100).optional(),
  model: z.string().min(2).max(50),
  manufacturer: z.string().min(2).max(100),
  airline: z.string().min(2).max(100),
  serialNumber: z.string().min(3).max(50),
  yearOfManufacture: z.number().int().min(1950).max(2030),
  totalFlightHours: z.number().min(0).optional().default(0),
  totalFlightCycles: z.number().int().min(0).optional().default(0),
  assignedHangar: z.string().max(100).optional(),
  imageUrl: z.string().url().optional(),
});

export const UpdateAircraftSchema = CreateAircraftSchema.partial();

export const AircraftQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'GROUNDED', 'RETIRED']).optional(),
  search: z.string().optional(),
});

export type CreateAircraftInput = z.infer<typeof CreateAircraftSchema>;
export type UpdateAircraftInput = z.infer<typeof UpdateAircraftSchema>;
