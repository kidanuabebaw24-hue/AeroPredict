export type RiskLevel = 'Healthy' | 'Warning' | 'Critical';
export type AircraftModel = 'A350-900' | 'B777-200LR' | 'B787-9' | 'B787-8' | 'B737 MAX 8' | 'B777-300ER' | 'Dash-8 Q400';
export type AirlineName = 
  | 'Ethiopian Airlines'
  | 'Ethiopian Cargo & Logistics'
  | 'Star Alliance Partner';

export const SUBSYSTEM_CATEGORY_OPTIONS = [
  'Engine',
  'Hydraulic System',
  'Fuel System',
  'Electrical System',
  'Landing Gear',
  'Flight Control System',
  'Avionics',
  'Environmental Control System',
  'Battery',
  'Tail Controls',
] as const;

export type SubsystemName = (typeof SUBSYSTEM_CATEGORY_OPTIONS)[number] | 'Hydraulic';

export type PredictionMaintenanceStatus =
  | 'NO_ACTION'
  | 'WORK_ORDER_CREATED'
  | 'MAINTENANCE_IN_PROGRESS'
  | 'INSPECTION_COMPLETED'
  | 'RESOLVED'
  | 'CLOSED';

export interface SubsystemHealth {
  id: string;
  name: SubsystemName;
  status: 'Normal' | 'Degraded' | 'Critical Failure Risk';
  healthPercentage: number;
  riskLevel: RiskLevel;
  sensorCount: number;
  trendIndicator: 'up' | 'down' | 'stable';
  lastCalibrated: string;
  notes: string;
}

export interface Aircraft {
  id: string; // e.g. "AC-101"
  tailNumber: string; // e.g. "ET-ATY"
  name?: string; // e.g. "Ertale", "Axum", "The Sahara"
  model: AircraftModel;
  airline: AirlineName;
  healthScore: number; // 0 - 100
  riskLevel: RiskLevel;
  aircraftStatus?: 'ACTIVE' | 'MAINTENANCE' | 'GROUNDED' | 'RETIRED';
  lastMaintenance: string; // YYYY-MM-DD
  nextScheduledMaintenance: string;
  remainingFlightHours: number; // RUL
  totalFlightHours: number;
  totalCycles: number;
  manufactureYear: number;
  currentLocation: {
    airport: string;
    city: string;
    coordinates: [number, number];
  };
  subsystems: SubsystemHealth[];
  activeAlertCount: number;
  predictedFailureRisk: number; // 0 - 100%
  assignedHangar?: string;
  image: string;
}

export interface SensorRecord {
  id: string;
  sensorId: string;
  name: string;
  category: SubsystemName;
  aircraftId: string;
  tailNumber: string;
  currentValue: number;
  min: number;
  max: number;
  avg: number;
  unit: string;
  status: 'Healthy' | 'Warning' | 'Critical';
  trend: 'up' | 'down' | 'stable';
  lastUpdated: string;
}

export interface XAiFeatureContribution {
  name: string;
  weightPercentage: number;
  description: string;
  impactValue: string;
  direction: 'increases_risk' | 'decreases_risk';
}

export interface AiPrediction {
  id: string;
  aircraftId: string;
  tailNumber: string;
  model: AircraftModel;
  airline: AirlineName;
  component: SubsystemName;
  componentId?: string;
  failureProbability: number;
  remainingUsefulLife: number;
  confidenceScore: number;
  predictedFailureDate: string;
  recommendedAction: string;
  riskLevel: RiskLevel;
  explainableFeatures: XAiFeatureContribution[];
  anomalyScore: number;
  predictionDate: string;
  maintenanceStatus?: PredictionMaintenanceStatus;
  workOrderId?: string;
  workOrderCode?: string;
  workOrderStatus?: string;
}

export interface MaintenanceTask {
  id: string;
  taskCode: string;
  aircraftId: string;
  tailNumber: string;
  model: AircraftModel;
  airline: AirlineName;
  component: SubsystemName;
  componentId?: string;
  componentName?: string;
  predictionId?: string;
  alertId?: string;
  taskDescription: string;
  recommendedAction?: string;
  technician: string;
  estimatedCost: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  dueDate: string;
  completedDate?: string;
  createdAt?: string;
  status: 'Upcoming' | 'In Progress' | 'Completed' | 'Deferred';
  rawStatus?: string;
  hangarLocation: string;
  estimatedDurationHours: number;
  notes?: string;
}

export interface FleetAlert {
  id: string;
  aircraftId: string;
  tailNumber: string;
  component: SubsystemName;
  componentId?: string;
  severity: 'Critical' | 'Warning' | 'Info' | 'Resolved';
  title: string;
  description: string;
  date: string;
  timestamp: string;
  acknowledged: boolean;
  recommendedAction: string;
  maintenanceStatus?: PredictionMaintenanceStatus;
  workOrderId?: string;
  workOrderCode?: string;
  workOrderStatus?: string;
}

export interface FleetMetricsSummary {
  overallHealthScore: number;
  totalFleetCount: number;
  healthyCount: number;
  warningCount: number;
  criticalCount: number;
  aircraftRequiringMaintenance?: number;
  activeAlerts: number;
  predictionsTodayCount: number;
  maintenanceTasksCount: number;
  totalWorkOrders?: number;
  openWorkOrders?: number;
  inProgressWorkOrders?: number;
  completedWorkOrders?: number;
  criticalMaintenanceCount?: number;
  fleetAvailabilityPercent: number;
  predictionAccuracyPercent: number;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  createdAt: string;
  user?: {
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export interface ReliabilityAnalyticsData {
  workOrders: {
    open: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    total: number;
  };
  totalEstimatedCost: number;
  completedCost: number;
  predictionsCount: number;
  mitigatedPredictions: number;
  openAlertsCount: number;
  subsystemDistribution: Array<{ name: string; value: number; color: string }>;
}

export interface PendingWorkOrderDraft {
  aircraftId: string;
  component: SubsystemName;
  componentId?: string;
  predictionId?: string;
  alertId?: string;
  description: string;
  recommendedAction?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  maintenanceType?: 'SCHEDULED' | 'UNSCHEDULED' | 'PREDICTIVE' | 'CORRECTIVE';
}

export interface TimeSeriesSensorPoint {
  timestamp: string;
  timeLabel: string;
  engineTemp: number;
  oilPressure: number;
  vibration: number;
  fuelConsumption: number;
  batteryVoltage: number;
  hydraulicPressure: number;
}
