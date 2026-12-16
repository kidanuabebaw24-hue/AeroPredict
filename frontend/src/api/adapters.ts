import {
  Aircraft,
  AircraftModel,
  AirlineName,
  AiPrediction,
  FleetAlert,
  FleetMetricsSummary,
  MaintenanceTask,
  RiskLevel,
  SensorRecord,
  SubsystemHealth,
  SubsystemName,
  TimeSeriesSensorPoint,
} from '../types/fleet';

import {
  AircraftBackend,
  AircraftComponentBackend,
  AlertBackend,
  DashboardOverviewBackend,
  MaintenanceRecordBackend,
  PredictionBackend,
  SensorReadingBackend,
} from './types';

export function normalizeSubsystemLabel(raw?: string | null): SubsystemName {
  if (!raw || !raw.trim()) return 'Engine';
  const lower = raw.trim().toLowerCase();

  if (lower.includes('hydraulic')) return 'Hydraulic System';
  if (lower.includes('fuel')) return 'Fuel System';
  if (lower.includes('electrical') || lower.includes('idg') || lower.includes('dc bus')) return 'Electrical System';
  if (lower.includes('landing gear') || lower.includes('landing_gear') || lower.includes('brake') || lower.includes('strut')) return 'Landing Gear';
  if (lower.includes('flight control') || lower.includes('flight_control') || lower.includes('actuator')) return 'Flight Control System';
  if (lower.includes('environmental') || lower.includes('ecs') || lower.includes('cabin')) return 'Environmental Control System';
  if (lower.includes('avionics')) return 'Avionics';
  if (lower.includes('battery')) return 'Battery';
  if (lower.includes('tail')) return 'Tail Controls';
  if (
    lower.includes('engine') ||
    lower.includes('oilpressure') ||
    lower.includes('oil_pressure') ||
    lower.includes('vibration') ||
    lower.includes('turbine') ||
    lower.includes('propulsion')
  ) {
    return 'Engine';
  }
  return raw.trim() as SubsystemName;
}

export function subsystemsMatch(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const na = normalizeSubsystemLabel(a).toLowerCase();
  const nb = normalizeSubsystemLabel(b).toLowerCase();
  if (na === nb) return true;
  const pair = new Set([na, nb]);
  if (pair.has('hydraulic') && pair.has('hydraulic system')) return true;
  if (pair.has('tail controls') && pair.has('flight control system')) return true;
  return false;
}

export function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 80) return 'Healthy';
  if (score >= 50) return 'Warning';
  return 'Critical';
}

export function mapBackendAircraftToFrontend(
  a: AircraftBackend,
  components: AircraftComponentBackend[] = [],
  predictions: PredictionBackend[] = []
): Aircraft {
  const riskLevel = scoreToRiskLevel(a.healthScore);
  const topPred = predictions.find((p) => p.aircraftId === a.id);

  const defaultSubsystems: SubsystemName[] = [
    'Engine',
    'Hydraulic',
    'Fuel System',
    'Landing Gear',
    'Electrical System',
    'Avionics',
    'Battery',
    'Tail Controls',
  ];

  const mappedSubsystems: SubsystemHealth[] = defaultSubsystems.map((subName, idx) => {
    const comp = components.find((c) => c.name.toLowerCase().includes(subName.toLowerCase()));
    const compScore = comp ? comp.healthScore : Math.max(30, Math.min(99, a.healthScore + (idx % 2 === 0 ? 3 : -4)));
    const compRisk = scoreToRiskLevel(compScore);

    return {
      id: comp ? comp.id : `sub-${a.id}-${idx}`,
      name: subName,
      status: compRisk === 'Healthy' ? 'Normal' : compRisk === 'Warning' ? 'Degraded' : 'Critical Failure Risk',
      healthPercentage: compScore,
      riskLevel: compRisk,
      sensorCount: 8 + (idx * 2),
      trendIndicator: compScore < 60 ? 'down' : compScore < 80 ? 'stable' : 'up',
      lastCalibrated: comp?.lastMaintenanceDate
        ? new Date(comp.lastMaintenanceDate).toISOString().split('T')[0]
        : '2026-05-20',
      notes: comp ? `Status: ${comp.status}. Serial: ${comp.serialNumber}` : 'Nominal operational status.',
    };
  });

  return {
    id: a.id,
    tailNumber: a.tailNumber || a.registration,
    name: a.name || (a.registration === 'AP-001' ? 'Ertale' : a.registration === 'AP-002' ? 'The Sahara' : 'Prototype'),
    model: (a.model || 'A350-900') as AircraftModel,
    airline: (a.airline || 'Ethiopian Airlines') as AirlineName,
    healthScore: a.healthScore,
    riskLevel,
    aircraftStatus: a.status,
    lastMaintenance: '2026-05-20',
    nextScheduledMaintenance: '2026-09-20',
    remainingFlightHours: topPred ? topPred.estimatedRemainingHours : Math.round(a.healthScore * 12),
    totalFlightHours: a.totalFlightHours,
    totalCycles: a.totalFlightCycles,
    manufactureYear: a.yearOfManufacture,
    currentLocation: {
      airport: 'ADD',
      city: 'Addis Ababa',
      coordinates: [8.9779, 38.7993],
    },
    subsystems: mappedSubsystems,
    activeAlertCount: riskLevel === 'Critical' ? 2 : riskLevel === 'Warning' ? 1 : 0,
    predictedFailureRisk: topPred ? topPred.riskScore : Math.max(0, 100 - a.healthScore),
    assignedHangar: a.assignedHangar || 'Simulation Hangar A',
    image: a.imageUrl || ((a.model || '').includes('350') ? '/ethiopian-a350.jpg' : '/ethiopian-b777.jpg'),
  };
}

export function mapBackendPredictionToFrontend(p: PredictionBackend): AiPrediction {
  const riskLevel: RiskLevel =
    p.riskLevel === 'CRITICAL'
      ? 'Critical'
      : p.riskLevel === 'HIGH' || p.riskLevel === 'MEDIUM'
      ? 'Warning'
      : 'Healthy';

  const latestWo = p.maintenanceRecords?.[0];
  const resolvedComponent = normalizeSubsystemLabel(
    p.subsystemCategory || p.component?.name || p.component?.type || p.failureType
  );

  return {
    id: p.id,
    aircraftId: p.aircraftId,
    tailNumber: p.aircraft?.tailNumber || p.aircraft?.registration || p.aircraftId,
    model: (p.aircraft?.model || 'A350-900') as AircraftModel,
    airline: 'Ethiopian Airlines',
    component: resolvedComponent,
    componentId: p.componentId,
    failureProbability: p.riskScore,
    remainingUsefulLife: p.estimatedRemainingHours,
    confidenceScore: p.confidence,
    predictedFailureDate: new Date(Date.now() + p.estimatedRemainingHours * 3600 * 1000).toISOString().split('T')[0],
    recommendedAction: p.recommendedAction,
    riskLevel,
    explainableFeatures: (p.explainableFeatures || []).map((f) => ({
      name: f.name,
      weightPercentage: f.weightPercentage,
      description: f.description,
      impactValue: f.impactValue,
      direction: f.direction,
    })),
    anomalyScore: Number((p.riskScore / 100).toFixed(2)),
    predictionDate: p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    maintenanceStatus: p.maintenanceStatus || (latestWo ? 'WORK_ORDER_CREATED' : 'NO_ACTION'),
    workOrderId: latestWo?.id,
    workOrderCode: latestWo?.taskCode,
    workOrderStatus: latestWo?.status,
  };
}

export function mapBackendAlertToFrontend(a: AlertBackend): FleetAlert {
  const severity: 'Critical' | 'Warning' | 'Info' | 'Resolved' =
    a.status === 'RESOLVED'
      ? 'Resolved'
      : a.severity === 'CRITICAL'
      ? 'Critical'
      : a.severity === 'WARNING'
      ? 'Warning'
      : 'Info';

  const latestWo = a.maintenanceRecords?.[0];
  const resolvedComponent = normalizeSubsystemLabel(
    a.subsystemCategory || a.component?.name || a.component?.type || a.sensorName || a.title
  );

  return {
    id: a.id,
    aircraftId: a.aircraftId,
    tailNumber: a.aircraft?.tailNumber || a.aircraft?.registration || a.aircraftId,
    component: resolvedComponent,
    componentId: a.componentId,
    severity,
    title: a.title,
    description: a.message,
    date: a.createdAt ? new Date(a.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    timestamp: a.createdAt
      ? new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    acknowledged: a.status === 'ACKNOWLEDGED' || a.status === 'RESOLVED',
    recommendedAction: a.message,
    maintenanceStatus: a.maintenanceStatus || (latestWo ? 'WORK_ORDER_CREATED' : 'NO_ACTION'),
    workOrderId: latestWo?.id,
    workOrderCode: latestWo?.taskCode,
    workOrderStatus: latestWo?.status,
  };
}

export function mapBackendMaintenanceToFrontend(m: MaintenanceRecordBackend): MaintenanceTask {
  const priority: 'Low' | 'Medium' | 'High' | 'Critical' =
    m.priority === 'CRITICAL'
      ? 'Critical'
      : m.priority === 'HIGH'
      ? 'High'
      : m.priority === 'MEDIUM'
      ? 'Medium'
      : 'Low';

  const status: 'Upcoming' | 'In Progress' | 'Completed' | 'Deferred' =
    m.status === 'IN_PROGRESS'
      ? 'In Progress'
      : m.status === 'COMPLETED'
      ? 'Completed'
      : m.status === 'DEFERRED' || m.status === 'CANCELLED'
      ? 'Deferred'
      : 'Upcoming';

  const resolvedSubsystem = normalizeSubsystemLabel(
    m.subsystemCategory || m.component?.name || m.component?.type
  );

  return {
    id: m.id,
    taskCode: m.taskCode,
    aircraftId: m.aircraftId,
    tailNumber: m.aircraft?.tailNumber || m.aircraft?.registration || m.aircraftId,
    model: (m.aircraft?.model || 'A350-900') as AircraftModel,
    airline: (m.aircraft?.airline || 'Ethiopian Airlines') as AirlineName,
    component: resolvedSubsystem,
    componentId: m.componentId || m.component?.id,
    componentName: m.component?.name,
    predictionId: m.predictionId,
    alertId: m.alertId,
    taskDescription: m.description,
    recommendedAction: m.recommendedAction,
    technician: m.technician,
    estimatedCost: m.estimatedCost || 15000,
    priority,
    dueDate: m.scheduledDate ? new Date(m.scheduledDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    completedDate: m.completedDate ? new Date(m.completedDate).toISOString().split('T')[0] : undefined,
    createdAt: m.createdAt ? new Date(m.createdAt).toISOString().split('T')[0] : undefined,
    status,
    rawStatus: m.status,
    hangarLocation: m.hangarLocation || 'Addis Ababa MRO Hangar 1',
    estimatedDurationHours: m.estimatedHours || 8,
    notes: m.notes,
  };
}

export function mapBackendSensorReadingToTimeSeries(r: SensorReadingBackend): TimeSeriesSensorPoint {
  const dateObj = new Date(r.timestamp);
  const timeLabel = isNaN(dateObj.getTime())
    ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return {
    timestamp: r.timestamp,
    timeLabel,
    engineTemp: r.engineTemperature ?? 87,
    oilPressure: r.oilPressure ?? 45,
    vibration: r.engineVibration ?? 0.25,
    fuelConsumption: r.fuelFlow ?? 2400,
    batteryVoltage: r.batteryVoltage ?? 28.0,
    hydraulicPressure: r.hydraulicPressure ?? 3000,
  };
}

export function mapBackendOverviewToFrontend(
  ov: DashboardOverviewBackend,
  predictionsCount = 0,
  tasksCount = 0,
  alertsCount = 0
): FleetMetricsSummary {
  return {
    overallHealthScore: ov.averageFleetHealth,
    totalFleetCount: ov.totalAircraft,
    healthyCount: ov.healthyAircraft,
    warningCount: ov.warningAircraft,
    criticalCount: ov.criticalAircraft,
    aircraftRequiringMaintenance: ov.aircraftRequiringMaintenance,
    activeAlerts: ov.activeAlerts ?? alertsCount,
    predictionsTodayCount: ov.predictionsTodayCount ?? predictionsCount,
    maintenanceTasksCount: ov.maintenanceTasks ?? tasksCount,
    totalWorkOrders: ov.totalWorkOrders ?? tasksCount,
    openWorkOrders: ov.openWorkOrders ?? 0,
    inProgressWorkOrders: ov.inProgressWorkOrders ?? 0,
    completedWorkOrders: ov.completedWorkOrders ?? 0,
    criticalMaintenanceCount: ov.criticalMaintenanceCount ?? 0,
    fleetAvailabilityPercent: ov.fleetAvailabilityPercent ?? 95.0,
    predictionAccuracyPercent: 98.4,
  };
}
