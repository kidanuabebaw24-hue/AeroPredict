import winston from 'winston';
import { env } from '../config/env';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, ...meta }) => {
    const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
    return `${ts} [${level}]: ${message}${metaStr}`;
  })
);

const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  winston.format.json()
);

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  levels: { ...winston.config.npm.levels, http: 5 },
  format: env.IS_PRODUCTION ? prodFormat : devFormat,
  transports: [
    new winston.transports.Console(),
  ],
  defaultMeta: {},
});

// Redact sensitive fields helper
export function sanitizeLog(obj: Record<string, unknown>): Record<string, unknown> {
  const SENSITIVE = new Set(['password', 'passwordHash', 'token', 'secret', 'authorization']);
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) =>
      SENSITIVE.has(k.toLowerCase()) ? [k, '[REDACTED]'] : [k, v]
    )
  );
}
