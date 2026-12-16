import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient; dbAvailable: boolean };

/** Set to false once we detect the DB is unreachable, so we fail fast without waiting for TCP timeout */
export let dbAvailable = globalForPrisma.dbAvailable ?? true;

export function markDbUnavailable(): void {
  dbAvailable = false;
  globalForPrisma.dbAvailable = false;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [
      { level: 'warn',  emit: 'event' },
      { level: 'error', emit: 'event' },
    ],
    datasources: {
      db: {
        // Add connection_timeout=3s and pool_timeout=3s so Prisma fails fast
        url: (() => {
          const url = process.env.DATABASE_URL ?? '';
          if (!url) return url;
          try {
            const u = new URL(url);
            if (!u.searchParams.has('connect_timeout')) u.searchParams.set('connect_timeout', '3');
            if (!u.searchParams.has('pool_timeout')) u.searchParams.set('pool_timeout', '3');
            return u.toString();
          } catch {
            return url;
          }
        })(),
      },
    },
  });

prisma.$on('warn' as never, (e: unknown) => {
  logger.warn('Prisma warning', { event: e });
});

prisma.$on('error' as never, (e: unknown) => {
  logger.error('Prisma error', { event: e });
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function ensureSchemaUpToDate(): Promise<void> {
  const statements = [
    `DO $$ BEGIN
      CREATE TYPE "PredictionMaintenanceStatus" AS ENUM (
        'NO_ACTION',
        'WORK_ORDER_CREATED',
        'MAINTENANCE_IN_PROGRESS',
        'INSPECTION_COMPLETED',
        'RESOLVED',
        'CLOSED'
      );
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;`,
    `ALTER TABLE "predictions"
      ADD COLUMN IF NOT EXISTS "subsystem_category" TEXT,
      ADD COLUMN IF NOT EXISTS "maintenance_status" "PredictionMaintenanceStatus" NOT NULL DEFAULT 'NO_ACTION';`,
    `ALTER TABLE "maintenance_records"
      ADD COLUMN IF NOT EXISTS "subsystem_category" TEXT,
      ADD COLUMN IF NOT EXISTS "prediction_id" TEXT,
      ADD COLUMN IF NOT EXISTS "alert_id" TEXT,
      ADD COLUMN IF NOT EXISTS "recommended_action" TEXT;`,
    `ALTER TABLE "alerts"
      ADD COLUMN IF NOT EXISTS "subsystem_category" TEXT,
      ADD COLUMN IF NOT EXISTS "maintenance_status" "PredictionMaintenanceStatus" NOT NULL DEFAULT 'NO_ACTION';`,
    `CREATE INDEX IF NOT EXISTS "predictions_maintenance_status_idx" ON "predictions"("maintenance_status");`,
    `CREATE INDEX IF NOT EXISTS "maintenance_records_component_id_idx" ON "maintenance_records"("component_id");`,
    `CREATE INDEX IF NOT EXISTS "maintenance_records_subsystem_category_idx" ON "maintenance_records"("subsystem_category");`,
    `CREATE INDEX IF NOT EXISTS "maintenance_records_prediction_id_idx" ON "maintenance_records"("prediction_id");`,
    `CREATE INDEX IF NOT EXISTS "maintenance_records_alert_id_idx" ON "maintenance_records"("alert_id");`,
    `CREATE INDEX IF NOT EXISTS "alerts_maintenance_status_idx" ON "alerts"("maintenance_status");`,
    `DO $$ BEGIN
      ALTER TABLE "maintenance_records"
        ADD CONSTRAINT "maintenance_records_prediction_id_fkey"
        FOREIGN KEY ("prediction_id") REFERENCES "predictions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;`,
    `DO $$ BEGIN
      ALTER TABLE "maintenance_records"
        ADD CONSTRAINT "maintenance_records_alert_id_fkey"
        FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;`,
  ];

  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }
}

export async function connectDatabase(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    markDbUnavailable();
    logger.info('No DATABASE_URL configured — operating in high-availability simulation mode');
    return;
  }
  await prisma.$connect();
  try {
    await ensureSchemaUpToDate();
  } catch (schemaErr) {
    logger.warn('Auto schema sync skipped or partially applied', { schemaErr });
  }
  logger.info('Database connected (Neon PostgreSQL)');
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  logger.info('Database disconnected');
}

export function isDbAvailable(): boolean {
  return dbAvailable;
}

/**
 * Wraps a Prisma query with a fast-fail guard.
 * If DB was already marked unavailable, throws immediately.
 * If the query fails with a connectivity error, marks DB unavailable for future calls.
 */
export async function withDb<T>(fn: () => Promise<T>): Promise<T> {
  if (!dbAvailable) {
    const err = new Error('DB unavailable (simulation mode)') as Error & { code: string; name: string };
    err.name = 'PrismaClientInitializationError';
    err.code = 'P1001';
    throw err;
  }
  try {
    return await fn();
  } catch (err: unknown) {
    const e = err as Record<string, unknown>;
    const code = typeof e?.code === 'string' ? e.code : '';
    const name = typeof e?.name === 'string' ? e.name : '';
    if (
      name === 'PrismaClientInitializationError' ||
      name === 'PrismaClientRustPanicError' ||
      code.startsWith('P1') ||
      code === 'P2024' ||
      code.startsWith('P20')
    ) {
      markDbUnavailable();
    }
    throw err;
  }
}
