/**
 * AeroPredict AI — Server Entry Point
 * SKYHigh Innovation Challenge 2026 — Research Prototype
 *
 * NOTE: All simulated data is fictional and for research purposes only.
 */

import http from 'http';
import app from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase, markDbUnavailable } from './config/prisma';
import { createSocketServer } from './websocket/socket';
import { stopAllSimulations } from './simulator/manager';
import { logger } from './utils/logger';

async function bootstrap(): Promise<void> {
  // 1. Connect to Neon PostgreSQL (non-fatal — simulation works without DB)
  try {
    await connectDatabase();
  } catch (err) {
    markDbUnavailable();
    logger.warn('Neon PostgreSQL database unreachable on current network environment. Running in high-availability simulation mode.', { err });
  }

  // 2. Create HTTP server from Express app
  const httpServer = http.createServer(app);

  // 3. Attach Socket.IO
  createSocketServer(httpServer);

  // 4. Start listening
  httpServer.listen(env.PORT, () => {
    logger.info(`
╔══════════════════════════════════════════════════════╗
║          AeroPredict AI — Backend Server             ║
║      SKYHigh Innovation Challenge 2026               ║
║      ⚠️  RESEARCH PROTOTYPE — SIMULATED DATA          ║
╠══════════════════════════════════════════════════════╣
║  HTTP:    http://localhost:${env.PORT}                     ║
║  Docs:    http://localhost:${env.PORT}/api/docs            ║
║  Health:  http://localhost:${env.PORT}/health              ║
║  WS:      ws://localhost:${env.PORT}                       ║
║  Env:     ${env.NODE_ENV.padEnd(42)}║
╚══════════════════════════════════════════════════════╝
    `);
  });

  // 5. Graceful shutdown
  async function shutdown(signal: string): Promise<void> {
    logger.info(`Received ${signal} — shutting down gracefully...`);
    await stopAllSimulations();
    httpServer.close(async () => {
      await disconnectDatabase();
      logger.info('Server closed.');
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', { err });
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', { reason });
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { err });
  process.exit(1);
});
