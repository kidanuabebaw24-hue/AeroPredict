import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

export interface TelemetryUpdatePayload {
  aircraftId: string;
  sessionId: string;
  scenario: string;
  tick: number;
  timestamp: string;
  engineTemperature: number;
  oilPressure: number;
  engineVibration: number;
  fuelFlow: number;
  batteryVoltage: number;
  hydraulicPressure: number;
  altitude: number;
  airspeed: number;
  outsideTemperature: number;
  exhaustGasTemp: number;
  hydraulicTemperature: number;
  health?: {
    score: number;
    status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
  };
  newAlerts?: string[];
  prediction?: {
    riskScore: number;
    riskLevel: string;
    failureType: string;
    estimatedRemainingHours: number;
    recommendedAction: string;
  } | null;
}

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let globalSocket: Socket | null = null;
let connectionCount = 0;

function getGlobalSocket(): Socket {
  if (!globalSocket) {
    globalSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    globalSocket.on('connect', () => {
      console.log('⚡ Socket.IO connected:', globalSocket?.id);
    });

    globalSocket.on('disconnect', (reason) => {
      console.log('🔌 Socket.IO disconnected:', reason);
    });

    globalSocket.on('connect_error', (error) => {
      console.warn('⚠️ Socket.IO connection error:', error.message);
    });
  }

  if (!globalSocket.connected) {
    globalSocket.connect();
  }

  return globalSocket;
}

export function useTelemetrySocket(
  selectedAircraftId?: string,
  onTelemetryUpdate?: (payload: TelemetryUpdatePayload) => void,
  options?: { trackState?: boolean }
) {
  const trackState = options?.trackState ?? true;
  const [isConnected, setIsConnected] = useState(false);
  const [latestData, setLatestData] = useState<TelemetryUpdatePayload | null>(null);
  const callbackRef = useRef(onTelemetryUpdate);

  useEffect(() => {
    callbackRef.current = onTelemetryUpdate;
  }, [onTelemetryUpdate]);

  useEffect(() => {
    const socket = getGlobalSocket();
    connectionCount++;

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    if (socket.connected) {
      setIsConnected(true);
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    // Subscribe to aircraft room if ID provided
    if (selectedAircraftId) {
      socket.emit('subscribe:aircraft', selectedAircraftId);
    }

    const handleTelemetry = (payload: TelemetryUpdatePayload) => {
      // Filter payload by selectedAircraftId if specified
      if (!selectedAircraftId || payload.aircraftId === selectedAircraftId) {
        if (trackState) {
          setLatestData(payload);
        }
        if (callbackRef.current) {
          callbackRef.current(payload);
        }
      }
    };

    socket.on('telemetry:update', handleTelemetry);

    return () => {
      connectionCount--;
      socket.off('telemetry:update', handleTelemetry);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);

      if (selectedAircraftId) {
        socket.emit('unsubscribe:aircraft', selectedAircraftId);
      }

      // If no components are listening, disconnect socket to avoid leaks
      if (connectionCount === 0 && globalSocket) {
        globalSocket.disconnect();
        globalSocket = null;
      }
    };
  }, [selectedAircraftId, trackState]);

  return { isConnected, latestData, socket: globalSocket };
}

export default useTelemetrySocket;
