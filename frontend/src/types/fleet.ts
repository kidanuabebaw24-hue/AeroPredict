export type RiskLevel = 'Healthy' | 'Warning' | 'Critical';
export type AircraftModel = 'A350-900' | 'B777-200LR' | 'B787-9' | 'B787-8' | 'B737 MAX 8' | 'B777-300ER' | 'Dash-8 Q400';
export type AirlineName = 
  | 'Ethiopian Airlines'
  | 'Ethiopian Cargo & Logistics'
  | 'Star Alliance Partner';

export type SubsystemName = 
  | 'Engine'
  | 'Hydraulic'
  | 'Fuel System'
  | 'Landing Gear'
  | 'Electrical System'
  | 'Avionics'
  | 'Battery'
  | 'Tail Controls';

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
  failureProbability: number;
  remainingUsefulLife: number;
  confidenceScore: number;
  predictedFailureDate: string;
  recommendedAction: string;
  riskLevel: RiskLevel;
  explainableFeatures: XAiFeatureContribution[];
  anomalyScore: number;
  predictionDate: string;
}

export interface MaintenanceTask {
  id: string;
  taskCode: string;
  aircraftId: string;
  tailNumber: string;
  model: AircraftModel;
  airline: AirlineName;
  component: SubsystemName;
  taskDescription: string;
  technician: string;
  estimatedCost: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  dueDate: string;
  status: 'Upcoming' | 'In Progress' | 'Completed' | 'Deferred';
  hangarLocation: string;
  estimatedDurationHours: number;
}

export interface FleetAlert {
  id: string;
  aircraftId: string;
  tailNumber: string;
  component: SubsystemName;
  severity: 'Critical' | 'Warning' | 'Info' | 'Resolved';
  title: string;
  description: string;
  date: string;
  timestamp: string;
  acknowledged: boolean;
  recommendedAction: string;
}

export interface FleetMetricsSummary {
  overallHealthScore: number;
  totalFleetCount: number;
  healthyCount: number;
  warningCount: number;
  criticalCount: number;
  activeAlerts: number;
  predictionsTodayCount: number;
  maintenanceTasksCount: number;
  fleetAvailabilityPercent: number;
  predictionAccuracyPercent: number;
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
