import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Look for .env in multiple plausible directories (cwd, backend/, project root)
const envCandidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'backend', '.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../backend/.env'),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const env = {
  NODE_ENV: optional('NODE_ENV', 'development'),
  PORT: parseInt(optional('PORT', '5000'), 10),
  DATABASE_URL: optional('DATABASE_URL', ''),
  JWT_SECRET: optional('JWT_SECRET', 'aeropredict-skyHigh2026-innovation-challenge-secret-key-minimum-64-chars-secure'),
  JWT_EXPIRES_IN: optional('JWT_EXPIRES_IN', '7d'),
  JWT_REFRESH_EXPIRES_IN: optional('JWT_REFRESH_EXPIRES_IN', '30d'),
  CLIENT_URL: optional('CLIENT_URL', 'http://localhost:5173'),
  SIMULATION_INTERVAL: parseInt(optional('SIMULATION_INTERVAL', '1000'), 10),
  MAX_CONCURRENT_SIMULATIONS: parseInt(optional('MAX_CONCURRENT_SIMULATIONS', '10'), 10),
  RATE_LIMIT_WINDOW_MS: parseInt(optional('RATE_LIMIT_WINDOW_MS', '900000'), 10),
  RATE_LIMIT_MAX_REQUESTS: parseInt(optional('RATE_LIMIT_MAX_REQUESTS', '200'), 10),
  LOG_LEVEL: optional('LOG_LEVEL', 'info'),
  IS_PRODUCTION: optional('NODE_ENV', 'development') === 'production',
  IS_DEVELOPMENT: optional('NODE_ENV', 'development') === 'development',
};

const STATIC_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

/**
 * Checks whether an HTTP/WebSocket Origin is allowed.
 * Supports comma-separated CLIENT_URL entries (ignoring trailing slashes),
 * local dev origins, and *.vercel.app deployment domains.
 */
export function isAllowedCorsOrigin(origin?: string): boolean {
  if (!origin) return true;
  const normalized = origin.trim().replace(/\/+$/, '');
  const configured = env.CLIENT_URL.split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (configured.includes(normalized) || STATIC_ALLOWED_ORIGINS.includes(normalized)) {
    return true;
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.vercel.app')) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}
