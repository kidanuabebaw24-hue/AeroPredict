export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
  meta?: {
    pagination?: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    [key: string]: unknown;
  };
}

export interface AircraftBackend {
  id: string;
  registration: string;
  tailNumber: string;
  name?: string;
  model: string;
  manufacturer: string;
  airline: string;
  serialNumber: string;
  yearOfManufacture: number;
  totalFlightHours: number;
  totalFlightCycles: number;
  healthScore: number;
  status: 'ACTIVE' | 'MAINTENANCE' | 'GROUNDED' | 'RETIRED';
  assignedHangar?: string;
  imageUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AircraftComponentBackend {
  id: string;
  aircraftId: string;
  name: string;
  type: string;
  partNumber: string;
  serialNumber: string;
  installationDate?: string;
  lastMaintenanceDate?: string;
  nextMaintenanceDate?: string;
  totalOperatingHours: number;
  healthScore: number;
  status: 'NORMAL' | 'DEGRADED' | 'CRITICAL' | 'REPLACED';
}

export interface SensorReadingBackend {
  id: string;
  aircraftId: string;
  componentId?: string;
  timestamp: string;
  engineTemperature?: number;
  oilPressure?: number;
  engineVibration?: number;
  fuelFlow?: number;
  batteryVoltage?: number;
  hydraulicPressure?: number;
  altitude?: number;
  airspeed?: number;
  outsideTemperature?: number;
  exhaustGasTemp?: number;
  hydraulicTemperature?: number;
  flightHours?: number;
  flightCycles?: number;
  scenarioType?: string;
}

export interface PredictionBackend {
  id: string;
  aircraftId: string;
  componentId?: string;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  failureType: string;
  confidence: number;
  estimatedRemainingHours: number;
  explanation: string[];
  recommendedAction: string;
  explainableFeatures: Array<{
    name: string;
    weightPercentage: number;
    description: string;
    impactValue: string;
    direction: 'increases_risk' | 'decreases_risk';
  }>;
  sensorSnapshot?: Record<string, unknown>;
  modelVersion: string;
  createdAt: string;
  aircraft?: {
    registration: string;
    tailNumber: string;
    model: string;
  };
}

export interface AlertBackend {
  id: string;
  aircraftId: string;
  componentId?: string;
  alertType?: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  title: string;
  message: string;
  sensorValue?: number;
  threshold?: number;
  sensorName?: string;
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  aircraft?: {
    registration: string;
    tailNumber: string;
    model: string;
  };
}

export interface MaintenanceRecordBackend {
  id: string;
  aircraftId: string;
  componentId?: string;
  taskCode: string;
  maintenanceType: 'SCHEDULED' | 'UNSCHEDULED' | 'INSPECTION' | 'MODIFICATION' | 'REPAIR';
  description: string;
  technician: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  scheduledDate: string;
  completedDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  estimatedCost?: number;
  actualCost?: number;
  hangarLocation?: string;
  notes?: string;
  createdAt: string;
  aircraft?: {
    registration: string;
    tailNumber: string;
    model: string;
  };
  component?: {
    name: string;
    type: string;
  };
}

export interface DashboardOverviewBackend {
  totalAircraft: number;
  healthyAircraft: number;
  warningAircraft: number;
  criticalAircraft: number;
  averageFleetHealth: number;
  activeAlerts: number;
  predictionsTodayCount: number;
  maintenanceTasks: number;
  activeSimulations: number;
  fleetAvailabilityPercent: number;
}

export interface SimulationSessionBackend {
  id: string;
  aircraftId: string;
  scenarioType: string;
  status: 'RUNNING' | 'PAUSED' | 'STOPPED';
  speed: number;
  tickCount: number;
  startedAt: string;
  pausedAt?: string;
  stoppedAt?: string;
}

export interface CopilotResponseBackend {
  aircraftId: string;
  question: string;
  answer: string;
  context: Record<string, unknown>;
  modelVersion: string;
  timestamp: string;
}

export interface UserBackend {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'ENGINEER' | 'TECHNICIAN' | 'VIEWER';
  lastLoginAt?: string;
  createdAt?: string;
}

export interface AuthResponseData {
  token: string;
  user: UserBackend;
}
