# AeroPredict AI — Backend

> **SKYHigh Innovation Challenge 2026 — Research Prototype**
> ⚠️ All aircraft data is SIMULATED. This is NOT real airline operational data.

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env and fill in:
#   DATABASE_URL  — your Neon PostgreSQL connection string
#   JWT_SECRET    — a strong random string (min 64 chars)
```

### 3. Run database migration
```bash
npx prisma migrate dev --name init
```

### 4. Seed the database
```bash
npx prisma db seed
```

### 5. Start development server
```bash
npm run dev
```

The server starts at **http://localhost:5000**

---

## Default Login Credentials (after seed)

| Email | Password | Role |
|-------|----------|------|
| admin@aeropredict.dev | AeroPredict2026! | ADMIN |
| engineer@aeropredict.dev | AeroPredict2026! | ENGINEER |
| technician@aeropredict.dev | AeroPredict2026! | TECHNICIAN |
| viewer@aeropredict.dev | AeroPredict2026! | VIEWER |

---

## API Documentation

Swagger UI: **http://localhost:5000/api/docs**

---

## Project Structure

```
src/
├── config/          # env, prisma, swagger
├── controllers/     # request handlers
├── middleware/      # auth, errorHandler, validate
├── repositories/    # DB queries (decoupled from controllers)
├── routes/          # Express routers
├── services/        # healthService, predictionService, alertService
├── simulator/       # engine.ts (tick logic), manager.ts (lifecycle)
├── types/           # TypeScript interfaces
├── utils/           # logger, response helpers, error classes
├── validators/      # Zod schemas
├── websocket/       # Socket.IO setup
├── __tests__/       # Jest test suites
├── app.ts           # Express app factory
└── server.ts        # HTTP + WebSocket bootstrap
prisma/
├── schema.prisma    # Database models
└── seed.ts          # Initial data
```

---

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login → JWT |
| GET  | /api/auth/me | Current user |

### Aircraft
| Method | Path | Description |
|--------|------|-------------|
| GET    | /api/aircraft | List all aircraft |
| GET    | /api/aircraft/:id | Get by ID or registration |
| POST   | /api/aircraft | Create aircraft |
| PUT    | /api/aircraft/:id | Update aircraft |
| DELETE | /api/aircraft/:id | Delete aircraft |
| GET    | /api/aircraft/:id/health | Health score + contributions |
| GET    | /api/aircraft/:id/components | Components list |
| GET    | /api/aircraft/:id/telemetry | Sensor history |
| GET    | /api/aircraft/:id/predictions | Predictions |
| GET    | /api/aircraft/:id/maintenance | Maintenance records |

### Simulation
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/simulation/start | Start simulation |
| POST | /api/simulation/stop/:sessionId | Stop simulation |
| POST | /api/simulation/pause/:sessionId | Pause |
| POST | /api/simulation/resume/:sessionId | Resume |
| GET  | /api/simulation/status | All active sessions |
| GET  | /api/simulation/status/:sessionId | Single session status |
| GET  | /api/simulation/sessions | DB session history |
| POST | /api/simulation/scenario | Change scenario |

### Sensors
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/sensors/latest/:aircraftId | Latest reading |
| GET | /api/sensors/history/:aircraftId | Historical readings |
| GET | /api/sensors/:aircraftId/trends | Trend analysis |

### Alerts
| Method | Path | Description |
|--------|------|-------------|
| GET    | /api/alerts | List alerts (filter by aircraftId, severity, status) |
| PATCH  | /api/alerts/:id/acknowledge | Acknowledge alert |
| PATCH  | /api/alerts/:id/resolve | Resolve alert |

### Predictions
| Method | Path | Description |
|--------|------|-------------|
| GET  | /api/predictions | List predictions |
| GET  | /api/predictions/:id | Single prediction |
| POST | /api/predictions/run/:aircraftId | Run manual prediction |

### Maintenance
| Method | Path | Description |
|--------|------|-------------|
| GET  | /api/maintenance | List maintenance records |
| GET  | /api/maintenance/:id | Single record |
| POST | /api/maintenance | Create record |
| PUT  | /api/maintenance/:id | Update record |

### Dashboard
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/dashboard/overview | Fleet analytics summary |

### AeroCopilot
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/copilot/query | AI assistant query |

---

## WebSocket Events (Socket.IO)

Connect to `ws://localhost:5000`

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `subscribe:aircraft` | `aircraftId: string` | Subscribe to aircraft telemetry room |
| `unsubscribe:aircraft` | `aircraftId: string` | Unsubscribe |

### Server → Client
| Event | Description |
|-------|-------------|
| `connected` | Connection acknowledgement |
| `telemetry:update` | Emitted every simulation tick |

### `telemetry:update` payload
```json
{
  "aircraftId": "...",
  "sessionId": "...",
  "scenario": "ENGINE_BEARING_DEGRADATION",
  "tick": 42,
  "timestamp": "2026-08-09T10:00:00.000Z",
  "engineTemperature": 94.3,
  "oilPressure": 34.2,
  "engineVibration": 0.612,
  "fuelFlow": 2450.0,
  "batteryVoltage": 27.8,
  "hydraulicPressure": 2980.0,
  "altitude": 35000,
  "airspeed": 480,
  "outsideTemperature": -55,
  "exhaustGasTemp": 685.4,
  "hydraulicTemperature": 69.2,
  "health": {
    "score": 58,
    "status": "WARNING"
  },
  "newAlerts": ["alert-id-1"],
  "prediction": {
    "riskScore": 72,
    "riskLevel": "HIGH",
    "failureType": "Engine Bearing Degradation",
    "estimatedRemainingHours": 84,
    "recommendedAction": "Schedule borescope inspection..."
  }
}
```

---

## Simulation Scenarios

| Scenario | Key Effect |
|----------|-----------|
| `NORMAL_FLIGHT` | All sensors stable around normal values |
| `ENGINE_BEARING_DEGRADATION` | Temp ↑, Oil ↓, Vibration ↑ (gradual) |
| `HYDRAULIC_LEAK` | Hydraulic pressure ↓ (gradual) |
| `BATTERY_DEGRADATION` | Battery voltage ↓ (gradual) |
| `FUEL_SYSTEM_DEGRADATION` | Erratic fuel flow, slight temp ↑ |
| `ENGINE_OVERHEATING` | Rapid temperature ↑ |

### Start simulation example
```json
POST /api/simulation/start
{
  "aircraftId": "AP-001",
  "scenario": "ENGINE_BEARING_DEGRADATION",
  "speed": 10
}
```
`speed: 10` = 10x simulation acceleration (1 real second = 10 simulated seconds)

---

## AeroCopilot Example

```json
POST /api/copilot/query
{
  "aircraftId": "AP-001",
  "question": "Why is this aircraft at high risk?"
}
```

Response includes:
- `answer` — natural language response
- `context` — full sensor data, trends, alerts, predictions (ready for LLM injection)
- `modelVersion` — currently `copilot-rule-based-v1`

---

## Data Flow

```
Scenario Config
     ↓
Tick Function (engine.ts)
     ↓
Manager.tickSimulation()
     ↓
┌────────────┬───────────────┬──────────────┐
│ PostgreSQL  │ Health Service │ Alert Engine │
│  (persist)  │  (score 0-100) │ (thresholds) │
└────────────┴───────────────┴──────────────┘
     ↓                              ↓
Prediction Service          Socket.IO emit
     ↓                          telemetry:update
  DB persist                       ↓
                            React Dashboard
```

---

## Running Tests

```bash
npm test
```

Tests cover:
- Simulation engine (all 6 scenarios, physical clamps)
- Health calculation service
- Prediction service

---

## Docker

```bash
# Build
docker build -t aeropredict-backend .

# Run (provide your Neon DATABASE_URL)
docker run -p 4000:4000 \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_SECRET="your-secret-here" \
  aeropredict-backend
```

---

## Frontend Integration (Axios example)

```typescript
import axios from 'axios';
import { io } from 'socket.io-client';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: { Authorization: `Bearer ${token}` }
});

// Get fleet overview
const overview = await api.get('/dashboard/overview');

// Start simulation
await api.post('/simulation/start', {
  aircraftId: 'AP-001',
  scenario: 'ENGINE_BEARING_DEGRADATION',
  speed: 10
});

// Subscribe to real-time telemetry
const socket = io('http://localhost:5000');
socket.emit('subscribe:aircraft', 'aircraft-db-id');
socket.on('telemetry:update', (data) => {
  console.log('Health:', data.health.score);
  console.log('Engine Temp:', data.engineTemperature);
});
```
