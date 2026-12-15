import request from 'supertest';
import app from '../app';
import { stopAllSimulations } from '../simulator/manager';

describe('AeroPredict End-to-End API & Integration Test Suite', () => {
  afterAll(async () => {
    await stopAllSimulations();
  });

  // ─── Health Check ──────────────────────────────────────────
  describe('Health Endpoint', () => {
    it('GET /health returns 200 with service information', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toContain('AeroPredict');
    });
  });

  // ─── Authentication ────────────────────────────────────────
  describe('Authentication Endpoints', () => {
    it('POST /api/auth/login provides a valid JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@aeropredict.dev',
          password: 'AeroPredict2026!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(typeof res.body.data.token).toBe('string');
    });

    it('GET /api/auth/me returns current user profile with token', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@aeropredict.dev',
          password: 'AeroPredict2026!',
        });
      const token = loginRes.body.data.token;

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.success).toBe(true);
      expect(meRes.body.data.email).toBeDefined();
    });
  });

  // ─── Dashboard Overview ────────────────────────────────────
  describe('Dashboard API', () => {
    it('GET /api/dashboard/overview returns fleet KPI metrics', async () => {
      const res = await request(app).get('/api/dashboard/overview');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('totalAircraft');
      expect(res.body.data).toHaveProperty('healthyAircraft');
      expect(res.body.data).toHaveProperty('warningAircraft');
      expect(res.body.data).toHaveProperty('criticalAircraft');
      expect(res.body.data).toHaveProperty('averageFleetHealth');
      expect(typeof res.body.data.averageFleetHealth).toBe('number');
    });
  });

  // ─── Aircraft Fleet & Telemetry ─────────────────────────────
  describe('Aircraft Endpoints', () => {
    it('GET /api/aircraft returns paginated list of aircraft', async () => {
      const res = await request(app).get('/api/aircraft?limit=10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0]).toHaveProperty('model');
    });

    it('GET /api/aircraft/:id resolves aircraft by ID or registration', async () => {
      const res = await request(app).get('/api/aircraft/AP-001');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('registration');
      expect(res.body.data).toHaveProperty('healthScore');
    });

    it('GET /api/aircraft/:id/components returns subsystem components without crashing', async () => {
      const res = await request(app).get('/api/aircraft/AP-001/components');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('GET /api/aircraft/:id/health returns diagnostic health breakdown', async () => {
      const res = await request(app).get('/api/aircraft/AP-001/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('score');
      expect(res.body.data).toHaveProperty('status');
    });

    it('GET /api/aircraft/:id/predictions returns prediction history', async () => {
      const res = await request(app).get('/api/aircraft/AP-001/predictions');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/aircraft/:id/maintenance returns maintenance work orders', async () => {
      const res = await request(app).get('/api/aircraft/AP-001/maintenance');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // ─── Sensors & Telemetry ────────────────────────────────────
  describe('Sensors API', () => {
    it('GET /api/sensors/latest/:aircraftId returns current telemetry values', async () => {
      const res = await request(app).get('/api/sensors/latest/AP-001');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('engineTemperature');
      expect(res.body.data).toHaveProperty('oilPressure');
      expect(res.body.data).toHaveProperty('engineVibration');
    });

    it('GET /api/sensors/history/:aircraftId returns chronological time series', async () => {
      const res = await request(app).get('/api/sensors/history/AP-001?limit=20');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // ─── Predictions ───────────────────────────────────────────
  describe('Predictions API', () => {
    it('GET /api/predictions returns fleet predictions list', async () => {
      const res = await request(app).get('/api/predictions?limit=10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('POST /api/predictions/run/:aircraftId triggers AI prediction calculation', async () => {
      const res = await request(app).post('/api/predictions/run/AP-001');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('riskScore');
      expect(res.body.data).toHaveProperty('riskLevel');
      expect(res.body.data).toHaveProperty('explainableFeatures');
    });
  });

  // ─── Alerts & Management ───────────────────────────────────
  describe('Alerts API', () => {
    it('GET /api/alerts returns operational alerts list', async () => {
      const res = await request(app).get('/api/alerts?limit=10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('PATCH /api/alerts/:id/acknowledge successfully acknowledges an alert', async () => {
      const res = await request(app).patch('/api/alerts/mock-alert-001/acknowledge');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ACKNOWLEDGED');
    });
  });

  // ─── Maintenance Work Orders ───────────────────────────────
  describe('Maintenance API', () => {
    it('GET /api/maintenance returns MRO work order queue', async () => {
      const res = await request(app).get('/api/maintenance?limit=10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('POST /api/maintenance creates a new work order task', async () => {
      const res = await request(app)
        .post('/api/maintenance')
        .send({
          aircraftId: 'AP-001',
          maintenanceType: 'SCHEDULED',
          description: 'High-pressure turbine sensor calibration',
          technician: 'Dr. Abera Bekele (Chief Avionics Lead)',
          priority: 'HIGH',
          scheduledDate: '2026-06-15',
          estimatedHours: 6,
          estimatedCost: 12500,
          hangarLocation: 'Addis Ababa MRO Hangar 1',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('taskCode');
      expect(res.body.data.priority).toBe('HIGH');
    });
  });

  // ─── AeroCopilot AI Query ──────────────────────────────────
  describe('AeroCopilot AI API', () => {
    it('POST /api/copilot/query generates context-aware diagnostic answer', async () => {
      const res = await request(app)
        .post('/api/copilot/query')
        .send({
          aircraftId: 'AP-001',
          question: 'Why is Aircraft AP-001 at risk?',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('answer');
      expect(typeof res.body.data.answer).toBe('string');
      expect(res.body.data.answer.length).toBeGreaterThan(10);
    });
  });

  // ─── Telemetry Simulation Engine Lifecycle ─────────────────
  describe('Simulation Engine Lifecycle', () => {
    let testSessionId: string;

    it('POST /api/simulation/start launches live physics simulation session', async () => {
      const res = await request(app)
        .post('/api/simulation/start')
        .send({
          aircraftId: 'AP-001',
          scenario: 'ENGINE_BEARING_DEGRADATION',
          speed: 5,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('sessionId');
      testSessionId = res.body.data.sessionId;
    });

    it('GET /api/simulation/status/:sessionId returns active state', async () => {
      if (!testSessionId) return;
      const res = await request(app).get(`/api/simulation/status/${testSessionId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('running');
    });

    it('POST /api/simulation/pause/:sessionId pauses session', async () => {
      if (!testSessionId) return;
      const res = await request(app).post(`/api/simulation/pause/${testSessionId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('POST /api/simulation/resume/:sessionId resumes session', async () => {
      if (!testSessionId) return;
      const res = await request(app).post(`/api/simulation/resume/${testSessionId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('POST /api/simulation/stop/:sessionId terminates session cleanly', async () => {
      if (!testSessionId) return;
      const res = await request(app).post(`/api/simulation/stop/${testSessionId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});

