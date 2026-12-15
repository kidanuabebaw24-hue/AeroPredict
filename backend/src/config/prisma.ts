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

export async function connectDatabase(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    markDbUnavailable();
    logger.info('No DATABASE_URL configured — operating in high-availability simulation mode');
    return;
  }
  await prisma.$connect();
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
