import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AeroPredict AI — Backend API',
      version: '1.0.0',
      description: `
## AeroPredict AI — Aircraft Predictive Maintenance API

**SKYHigh Innovation Challenge 2026 — Research Prototype**

> ⚠️ **IMPORTANT**: All aircraft data is SIMULATED research data.
> This is NOT real airline operational data.

### Features
- Real-time aircraft telemetry via WebSocket (Socket.IO)
- Simulation engine with 6 failure scenarios
- AI-ready prediction service (rule-based prototype)
- Alert engine with automatic threshold detection
- AeroCopilot API for contextual aircraft diagnostics
- JWT authentication with role-based access control

### WebSocket Events
- **telemetry:update** — emitted every simulation tick
- **subscribe:aircraft** — subscribe to a specific aircraft room
- **connected** — initial connection acknowledgement

### Demo Flow
1. POST /api/auth/login → get JWT token
2. POST /api/simulation/start → { aircraftId: "AP-001", scenario: "ENGINE_BEARING_DEGRADATION", speed: 10 }
3. Listen to Socket.IO event: telemetry:update
4. Watch health score degrade, alerts appear, predictions generate
5. POST /api/copilot/query → { aircraftId: "AP-001", question: "Why is this aircraft at high risk?" }
      `,
      contact: { name: 'AeroPredict Research Team' },
    },
    servers: [
      { url: 'http://localhost:5000', description: 'Development server' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Aircraft', description: 'Aircraft management' },
      { name: 'Simulation', description: 'Simulation control' },
      { name: 'Sensors', description: 'Sensor data and trends' },
      { name: 'Alerts', description: 'Alert management' },
      { name: 'Predictions', description: 'AI prediction records' },
      { name: 'Maintenance', description: 'Maintenance records' },
      { name: 'Dashboard', description: 'Fleet dashboard analytics' },
      { name: 'AeroCopilot', description: 'AI copilot assistant' },
    ],
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
