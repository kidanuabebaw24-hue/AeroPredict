import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';

import { env, isAllowedCorsOrigin } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

import authRoutes        from './routes/auth.routes';
import aircraftRoutes    from './routes/aircraft.routes';
import simulationRoutes  from './routes/simulation.routes';
import sensorRoutes      from './routes/sensor.routes';
import alertRoutes       from './routes/alert.routes';
import maintenanceRoutes from './routes/maintenance.routes';
import predictionRoutes  from './routes/prediction.routes';
import dashboardRoutes   from './routes/dashboard.routes';
import copilotRoutes     from './routes/copilot.routes';
import analyticsRoutes   from './routes/analytics.routes';
import notificationRoutes from './routes/notification.routes';
import auditRoutes       from './routes/audit.routes';

const app = express();

// ── Security middleware ────────────────────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false, // adjust for production
}));

app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedCorsOrigin(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Rate limiting ──────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

// ── Body parsing & compression ─────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(compression());

// ── HTTP request logging ───────────────────────────────────────
app.use(morgan(env.IS_PRODUCTION ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ── Health check ───────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AeroPredict AI Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    note: 'Research prototype — SKYHigh Innovation Challenge 2026',
  });
});

// ── API Documentation ──────────────────────────────────────────
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'AeroPredict AI — API Docs',
  customCss: '.swagger-ui .topbar { background-color: #1a1a2e; }',
}));
app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

// ── Routes ─────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/aircraft',     aircraftRoutes);
app.use('/api/simulation',   simulationRoutes);
app.use('/api/sensors',      sensorRoutes);
app.use('/api/alerts',       alertRoutes);
app.use('/api/maintenance',   maintenanceRoutes);
app.use('/api/work-orders',   maintenanceRoutes);
app.use('/api/predictions',   predictionRoutes);
app.use('/api/dashboard',     dashboardRoutes);
app.use('/api/copilot',       copilotRoutes);
app.use('/api/analytics',     analyticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/audit-logs',    auditRoutes);

// ── Error handling ─────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
