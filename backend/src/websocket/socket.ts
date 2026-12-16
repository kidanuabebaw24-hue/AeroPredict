/**
 * Socket.IO WebSocket Server
 * Handles real-time telemetry subscriptions from the React frontend.
 */

import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { isAllowedCorsOrigin } from '../config/env';
import { setSocketServer } from '../simulator/manager';
import { logger } from '../utils/logger';

let sharedIo: SocketServer | null = null;

export function emitSyncEvent(event: string, payload: unknown, aircraftId?: string): void {
  if (!sharedIo) return;
  sharedIo.emit(event, payload);
  if (aircraftId) {
    sharedIo.to(`aircraft:${aircraftId}`).emit(event, payload);
  }
}

export function createSocketServer(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedCorsOrigin(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by Socket.IO CORS`));
        }
      },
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

  sharedIo = io;

  // Register io with the simulation manager
  setSocketServer(io);

  logger.info('Socket.IO server initialized');
  return io;
}
