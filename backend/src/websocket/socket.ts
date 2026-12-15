/**
 * Socket.IO WebSocket Server
 * Handles real-time telemetry subscriptions from the React frontend.
 */

import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { env } from '../config/env';
import { setSocketServer } from '../simulator/manager';
import { logger } from '../utils/logger';

export function createSocketServer(httpServer: HttpServer): SocketServer {
  const allowedOrigins = [
    env.CLIENT_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ].filter(Boolean) as string[];

  const io = new SocketServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    logger.info(`WebSocket client connected: ${socket.id}`);

    // Client subscribes to a specific aircraft's telemetry
    socket.on('subscribe:aircraft', (aircraftId: string) => {
      socket.join(`aircraft:${aircraftId}`);
      logger.info(`Client ${socket.id} subscribed to aircraft:${aircraftId}`);
    });

    socket.on('unsubscribe:aircraft', (aircraftId: string) => {
      socket.leave(`aircraft:${aircraftId}`);
    });

    socket.on('disconnect', (reason) => {
      logger.info(`WebSocket client disconnected: ${socket.id} — ${reason}`);
    });

    // Send initial connection acknowledgement
    socket.emit('connected', {
      message: 'AeroPredict WebSocket connected',
      timestamp: new Date().toISOString(),
    });
  });

  // Register io with the simulation manager
  setSocketServer(io);

  logger.info('Socket.IO server initialized');
  return io;
}
