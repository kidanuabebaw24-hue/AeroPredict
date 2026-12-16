import request from 'supertest';
import app from '../app';
import { stopAllSimulations } from '../simulator/manager';
import * as socketModule from '../websocket/socket';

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

  // ─── Subsystem Category Persistence & Full-Stack Sync (Tests 1-8) ────────
  describe('MRO Work Order Subsystem Persistence & Application-Wide Sync', () => {
    it('Test 1: Engine work order persists subsystemCategory Engine in response, list, and detail', async () => {
      const createRes = await request(app)
        .post('/api/maintenance')
        .send({
          aircraftId: 'AP-001',
          subsystemCategory: 'Engine',
          maintenanceType: 'PREDICTIVE',
          description: 'Engine turbine blade borescope inspection',
          technician: 'Dr. Abera Bekele',
          priority: 'HIGH',
          scheduledDate: '2026-07-01',
          estimatedCost: 18000,
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.subsystemCategory).toBe('Engine');
      expect(createRes.body.data.component?.type).toBe('ENGINE');

      const woId = createRes.body.data.id;
      const detailRes = await request(app).get(`/api/maintenance/${woId}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.subsystemCategory).toBe('Engine');

      const listRes = await request(app).get('/api/maintenance?subsystem=Engine');
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.some((w: any) => w.id === woId && w.subsystemCategory === 'Engine')).toBe(true);
    });

    it('Test 2: Hydraulic System work order never defaults to Engine across list, detail, and aircraft endpoints', async () => {
      const emitSpy = jest.spyOn(socketModule, 'emitSyncEvent');
      const createRes = await request(app)
        .post('/api/maintenance')
        .send({
          aircraftId: 'AP-001',
          subsystemCategory: 'Hydraulic System',
          maintenanceType: 'CORRECTIVE',
          description: 'Main landing gear hydraulic actuator pressure seal replacement',
          technician: 'Eng. Dawit Tesfaye',
          priority: 'CRITICAL',
          scheduledDate: '2026-07-02',
          estimatedCost: 22400,
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.subsystemCategory).toBe('Hydraulic System');
      expect(createRes.body.data.component?.type).toBe('HYDRAULICS');
      expect(createRes.body.data.subsystemCategory).not.toBe('Engine');

      const woId = createRes.body.data.id;
      const detailRes = await request(app).get(`/api/maintenance/${woId}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.subsystemCategory).toBe('Hydraulic System');

      const acMaintRes = await request(app).get('/api/aircraft/AP-001/maintenance');
      expect(acMaintRes.status).toBe(200);
      const foundOnAircraft = acMaintRes.body.data.find((w: any) => w.id === woId);
      expect(foundOnAircraft).toBeDefined();
      expect(foundOnAircraft.subsystemCategory).toBe('Hydraulic System');

      // Verify Socket.IO sync events emitted
      const emittedEvents = emitSpy.mock.calls.map((c) => c[0]);
      expect(emittedEvents).toContain('workorder:created');
      expect(emittedEvents).toContain('aircraft:maintenanceUpdated');
      expect(emittedEvents).toContain('dashboard:updated');
      expect(emittedEvents).toContain('notification:created');
      emitSpy.mockRestore();
    });

    it('Test 3: Electrical System work order persists and supports editing to Flight Control System', async () => {
      const createRes = await request(app)
        .post('/api/maintenance')
        .send({
          aircraftId: 'AP-001',
          subsystemCategory: 'Electrical System',
          maintenanceType: 'SCHEDULED',
          description: 'Generator bus tie relay diagnostic',
          technician: 'Eng. Sara Mekonnen',
          priority: 'MEDIUM',
          scheduledDate: '2026-07-03',
          estimatedCost: 9500,
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.subsystemCategory).toBe('Electrical System');
      const woId = createRes.body.data.id;

      const updateRes = await request(app)
        .put(`/api/maintenance/${woId}`)
        .send({
          subsystemCategory: 'Flight Control System',
          description: 'Updated to Flight Control System servo calibration',
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.subsystemCategory).toBe('Flight Control System');

      const verifyRes = await request(app).get(`/api/maintenance/${woId}`);
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.subsystemCategory).toBe('Flight Control System');
    });

    it('Test 4 & 6: Work order linked to AI Prediction preserves original riskScore/RUL and syncs status transitions', async () => {
      const predListRes = await request(app).get('/api/predictions?limit=5');
      expect(predListRes.status).toBe(200);
      const targetPred = predListRes.body.data[0];
      expect(targetPred).toBeDefined();
      const origRisk = targetPred.riskScore;
      const origRul = targetPred.remainingUsefulLife;

      const createRes = await request(app)
        .post('/api/maintenance')
        .send({
          aircraftId: targetPred.aircraftId,
          subsystemCategory: 'Avionics',
          predictionId: targetPred.id,
          maintenanceType: 'PREDICTIVE',
          description: 'Avionics bus thermal drift remediation',
          recommendedAction: targetPred.recommendation || 'Inspect avionics cooling fan',
          technician: 'Dr. Abera Bekele',
          priority: 'HIGH',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.subsystemCategory).toBe('Avionics');
      expect(createRes.body.data.predictionId).toBe(targetPred.id);
      const woId = createRes.body.data.id;

      // Prediction workflow updates to WORK_ORDER_CREATED without altering original riskScore/RUL
      const predsAfterCreate = await request(app).get('/api/predictions?limit=5');
      const updatedPred1 = predsAfterCreate.body.data.find((p: any) => p.id === targetPred.id);
      expect(updatedPred1.maintenanceStatus).toBe('WORK_ORDER_CREATED');
      expect(updatedPred1.riskScore).toBe(origRisk);
      expect(updatedPred1.remainingUsefulLife).toBe(origRul);

      // Transition OPEN/PENDING -> IN_PROGRESS -> COMPLETED
      const inProgRes = await request(app)
        .patch(`/api/maintenance/${woId}/status`)
        .send({ status: 'IN_PROGRESS' });
      expect(inProgRes.status).toBe(200);
      expect(inProgRes.body.data.status).toBe('IN_PROGRESS');

      const predsInProg = await request(app).get('/api/predictions?limit=5');
      const updatedPred2 = predsInProg.body.data.find((p: any) => p.id === targetPred.id);
      expect(updatedPred2.maintenanceStatus).toBe('MAINTENANCE_IN_PROGRESS');

      const completedRes = await request(app)
        .patch(`/api/maintenance/${woId}/status`)
        .send({ status: 'COMPLETED' });
      expect(completedRes.status).toBe(200);
      expect(completedRes.body.data.status).toBe('COMPLETED');

      const predsCompleted = await request(app).get('/api/predictions?limit=5');
      const updatedPred3 = predsCompleted.body.data.find((p: any) => p.id === targetPred.id);
      expect(updatedPred3.maintenanceStatus).toBe('INSPECTION_COMPLETED');
      expect(updatedPred3.riskScore).toBe(origRisk);
    });

    it('Test 5 & 7: Work order linked to Alert keeps alert open until confirmed, and syncs Dashboard, Analytics, Notifications & Audit', async () => {
      const createRes = await request(app)
        .post('/api/maintenance')
        .send({
          aircraftId: 'AP-001',
          subsystemCategory: 'Environmental Control System',
          alertId: 'mock-alert-001',
          maintenanceType: 'CORRECTIVE',
          description: 'ECS pack valve actuator inspection from alert',
          technician: 'Eng. Hana Girma',
          priority: 'HIGH',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.subsystemCategory).toBe('Environmental Control System');
      expect(createRes.body.data.alertId).toBe('mock-alert-001');

      const alertsRes = await request(app).get('/api/alerts?limit=10');
      const linkedAlert = alertsRes.body.data.find((a: any) => a.id === 'mock-alert-001');
      expect(linkedAlert).toBeDefined();
      expect(linkedAlert.maintenanceStatus).toBe('WORK_ORDER_CREATED');
      expect(linkedAlert.status).not.toBe('RESOLVED');

      // Verify Dashboard, Analytics, Notifications & Audit reflect real records
      const dashRes = await request(app).get('/api/dashboard/overview');
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.data.totalWorkOrders).toBeGreaterThan(0);
      expect(Array.isArray(dashRes.body.data.latestMaintenanceActivities)).toBe(true);

      const analyticsRes = await request(app).get('/api/analytics/reliability');
      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.data.workOrders.total).toBeGreaterThan(0);

      const notifRes = await request(app).get('/api/notifications');
      expect(notifRes.status).toBe(200);
      expect(Array.isArray(notifRes.body.data)).toBe(true);
      expect(notifRes.body.data.length).toBeGreaterThan(0);

      const auditRes = await request(app).get('/api/audit-logs');
      expect(auditRes.status).toBe(200);
      expect(Array.isArray(auditRes.body.data)).toBe(true);
      expect(auditRes.body.data.length).toBeGreaterThan(0);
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

