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
  TimeSeriesSensorPoint 
} from '../types/fleet';

const MODELS: AircraftModel[] = ['A350-900', 'B777-200LR', 'B787-9', 'B787-8', 'B737 MAX 8', 'B777-300ER', 'Dash-8 Q400'];
const AIRLINES: AirlineName[] = ['Ethiopian Airlines', 'Ethiopian Airlines', 'Ethiopian Cargo & Logistics', 'Star Alliance Partner'];

const ETHIOPIAN_NAMES = [
  'Ertale', 'The Sahara', 'Axum', 'Lalibela', 'Sof Omar', 'Simien Mountains', 'Bale Mountains', 
  'Gonder', 'Harar', 'Lake Tana', 'Awash', 'Blue Nile', 'Danakil', 'Omo Valley',
  'Gheralta', 'Babile', 'Fasil Ghebbi', 'Tiya', 'Abiy Addi', 'Ras Dashen'
];

const AIRPORTS = [
  { airport: 'ADD', city: 'Addis Ababa, Ethiopia', coordinates: [38.7993, 8.9779] as [number, number] },
  { airport: 'NBO', city: 'Nairobi, Kenya', coordinates: [36.9275, -1.3192] as [number, number] },
  { airport: 'DXB', city: 'Dubai, UAE', coordinates: [55.3644, 25.2532] as [number, number] },
  { airport: 'JFK', city: 'New York, USA', coordinates: [-73.7781, 40.6413] as [number, number] },
  { airport: 'LHR', city: 'London, UK', coordinates: [-0.4543, 51.4700] as [number, number] },
  { airport: 'CDG', city: 'Paris, France', coordinates: [2.5500, 49.0097] as [number, number] },
  { airport: 'FRA', city: 'Frankfurt, Germany', coordinates: [8.5706, 50.0379] as [number, number] },
  { airport: 'JNB', city: 'Johannesburg, S. Africa', coordinates: [28.2460, -26.1392] as [number, number] },
  { airport: 'CAN', city: 'Guangzhou, China', coordinates: [113.2988, 23.3924] as [number, number] },
  { airport: 'BKK', city: 'Bangkok, Thailand', coordinates: [100.7501, 13.6900] as [number, number] }
];

const TECHNICIANS = [
  'Dr. Abera Bekele (Chief Avionics Lead)',
  'Tewodros Haile (Senior Propulsion Tech)',
  'Abebech Tadesse (Hydraulics Specialist)',
  'Mulugeta Worku (Airframe Lead)',
  'Selamawit Desta (Systems Diagnostic Engineer)',
  'Dawit Yilma (Turbine Reliability Lead)',
  'Yonas Berhanu (Electrical Systems Tech)',
  'Bethlehem Assefa (Gear & Structures Specialist)'
];

const SUBSYSTEM_LIST: SubsystemName[] = [
  'Engine', 'Hydraulic', 'Fuel System', 'Landing Gear', 'Electrical System', 'Avionics', 'Battery'
];

function pseudoRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

export function generateAircraftFleet(): Aircraft[] {
  const fleet: Aircraft[] = [];

  for (let i = 1; i <= 50; i++) {
    const seed = i * 42;
    const model = MODELS[(i - 1) % MODELS.length];
    const airline = AIRLINES[(i - 1) % AIRLINES.length];
    const airportObj = AIRPORTS[(i - 1) % AIRPORTS.length];

    let riskLevel: RiskLevel = 'Healthy';
    let healthScore = Math.floor(82 + pseudoRandom(seed) * 18); // 82-100

    if (i % 5 === 0) {
      riskLevel = 'Warning';
      healthScore = Math.floor(62 + pseudoRandom(seed) * 18);
    } else if (i % 12 === 0) {
      riskLevel = 'Critical';
      healthScore = Math.floor(40 + pseudoRandom(seed) * 20);
    }

    // Flagship #1 is ET-ATY (A350-900 "Ertale")
    // Flagship #2 is ET-ANN (B777-200LR "The Sahara")
    const tailNumber = i === 1 ? 'ET-ATY' : i === 2 ? 'ET-ANN' : i === 3 ? 'ET-AUA' : i === 4 ? 'ET-AOQ' : `ET-A${100 + i}`;
    const aircraftName = i === 1 ? 'Ertale' : i === 2 ? 'The Sahara' : ETHIOPIAN_NAMES[(i - 1) % ETHIOPIAN_NAMES.length];
    const aircraftModel: AircraftModel = i === 1 ? 'A350-900' : i === 2 ? 'B777-200LR' : model;
    const imagePath = i === 1 ? '/ethiopian-a350.jpg' : i === 2 ? '/ethiopian-b777.jpg' : (i % 2 === 0 ? '/ethiopian-b777.jpg' : '/ethiopian-a350.jpg');

    const id = `ET-${1000 + i}`;

    const totalFlightHours = Math.floor(3200 + pseudoRandom(seed + 1) * 28000);
    const totalCycles = Math.floor(totalFlightHours * 0.42);
    const remainingFlightHours = riskLevel === 'Critical' ? Math.floor(25 + pseudoRandom(seed) * 75) :
                                 riskLevel === 'Warning' ? Math.floor(120 + pseudoRandom(seed) * 350) :
                                 Math.floor(850 + pseudoRandom(seed) * 1400);

    const subsystems: SubsystemHealth[] = SUBSYSTEM_LIST.map((subName, subIdx) => {
      let subHealth = healthScore + Math.floor((pseudoRandom(seed + subIdx) - 0.5) * 12);
      subHealth = Math.max(35, Math.min(99, subHealth));

      let subRisk: RiskLevel = 'Healthy';
      let subStatus: 'Normal' | 'Degraded' | 'Critical Failure Risk' = 'Normal';

      if (subHealth < 60) {
        subRisk = 'Critical';
        subStatus = 'Critical Failure Risk';
      } else if (subHealth < 80) {
        subRisk = 'Warning';
        subStatus = 'Degraded';
      }

      return {
        id: `SUB-${id}-${subIdx}`,
        name: subName,
        status: subStatus,
        healthPercentage: subHealth,
        riskLevel: subRisk,
        sensorCount: Math.floor(14 + pseudoRandom(seed + subIdx * 3) * 26),
        trendIndicator: subHealth < 65 ? 'down' : subHealth > 88 ? 'up' : 'stable',
        lastCalibrated: '2026-06-20',
        notes: subRisk === 'Critical' ? 'Exceeding thermal envelope variance' : 'Nominal Ethiopian MRO telemetry'
      };
    });

    fleet.push({
      id,
      tailNumber,
      name: aircraftName,
      model: aircraftModel,
      airline,
      healthScore,
      riskLevel,
      lastMaintenance: `2026-06-${10 + (i % 18)}`,
      nextScheduledMaintenance: `2026-08-${1 + (i % 20)}`,
      remainingFlightHours,
      totalFlightHours,
      totalCycles,
      manufactureYear: 2018 + (i % 6),
      currentLocation: airportObj,
      subsystems,
      activeAlertCount: riskLevel === 'Critical' ? 3 : riskLevel === 'Warning' ? 1 : 0,
      predictedFailureRisk: 100 - healthScore,
      assignedHangar: `Addis Ababa MRO Hangar ${1 + (i % 4)}`,
      image: imagePath
    });
  }

  return fleet;
}

export function generateSensorRecords(fleet: Aircraft[]): SensorRecord[] {
  const records: SensorRecord[] = [];
  let recordIdCounter = 10000;

  const sensorConfigs = [
    { name: 'Engine Exhaust Gas Temp (EGT)', category: 'Engine' as SubsystemName, unit: '°C', base: 655, variance: 75, min: 400, max: 950 },
    { name: 'GE90 / Trent XWB Oil Pressure', category: 'Engine' as SubsystemName, unit: 'PSI', base: 56, variance: 14, min: 25, max: 85 },
    { name: 'Turbine Vibration Harmonic', category: 'Engine' as SubsystemName, unit: 'IPS', base: 0.32, variance: 0.40, min: 0.05, max: 1.2 },
    { name: 'Main Hydraulic Pressure', category: 'Hydraulic' as SubsystemName, unit: 'PSI', base: 3000, variance: 240, min: 2200, max: 3400 },
    { name: 'Hydraulic Fluid Temp', category: 'Hydraulic' as SubsystemName, unit: '°C', base: 70, variance: 18, min: 40, max: 110 },
    { name: 'Fuel Flow Rate (Left Engine)', category: 'Fuel System' as SubsystemName, unit: 'kg/h', base: 2480, variance: 380, min: 1200, max: 3800 },
    { name: 'Fuel Delivery Pressure', category: 'Fuel System' as SubsystemName, unit: 'PSI', base: 46, variance: 8, min: 20, max: 70 },
    { name: 'Landing Gear Brake Temp', category: 'Landing Gear' as SubsystemName, unit: '°C', base: 175, variance: 85, min: 25, max: 450 },
    { name: 'Strut Oleo Pressure', category: 'Landing Gear' as SubsystemName, unit: 'PSI', base: 1460, variance: 110, min: 1100, max: 1800 },
    { name: 'Main DC Bus Voltage', category: 'Electrical System' as SubsystemName, unit: 'V', base: 28.2, variance: 1.4, min: 22.0, max: 32.0 },
    { name: 'Integrated Drive Generator Load', category: 'Electrical System' as SubsystemName, unit: 'A', base: 112, variance: 30, min: 40, max: 180 },
    { name: 'Avionics Bay Cooling Airflow', category: 'Avionics' as SubsystemName, unit: 'CFM', base: 460, variance: 50, min: 250, max: 600 },
    { name: 'APU Battery Charge Level', category: 'Battery' as SubsystemName, unit: '%', base: 97, variance: 6, min: 65, max: 100 },
  ];

  fleet.forEach((aircraft, aIdx) => {
    for (let r = 0; r < 100; r++) {
      const config = sensorConfigs[r % sensorConfigs.length];
      const seed = aIdx * 1000 + r;

      let val = config.base + (pseudoRandom(seed) - 0.5) * config.variance * 2;
      val = Number(val.toFixed(2));

      let status: 'Healthy' | 'Warning' | 'Critical' = 'Healthy';
      if (val > config.base + config.variance * 0.75 || val < config.base - config.variance * 0.75) {
        status = 'Warning';
      }
      if (val > config.base + config.variance * 0.95 || val < config.base - config.variance * 0.95) {
        status = 'Critical';
      }

      records.push({
        id: `SR-${recordIdCounter++}`,
        sensorId: `ETH-${config.category.substring(0, 3).toUpperCase()}-${100 + (r % 30)}`,
        name: config.name,
        category: config.category,
        aircraftId: aircraft.id,
        tailNumber: aircraft.tailNumber,
        currentValue: val,
        min: config.min,
        max: config.max,
        avg: Number((config.base + (pseudoRandom(seed + 99) - 0.5) * 4).toFixed(2)),
        unit: config.unit,
        status,
        trend: pseudoRandom(seed) > 0.6 ? 'up' : pseudoRandom(seed) < 0.3 ? 'down' : 'stable',
        lastUpdated: `2026-07-23 13:${(10 + (r % 48)).toString().padStart(2, '0')}`
      });
    }
  });

  return records;
}

export function generateAiPredictions(fleet: Aircraft[]): AiPrediction[] {
  const predictions: AiPrediction[] = [];
  let predIdCounter = 5000;

  const failureScenarios = [
    {
      component: 'Engine' as SubsystemName,
      action: 'Perform borescope inspection on GE90 / Trent XWB High-Pressure Turbine Stage 2 blades at Addis MRO Hangar 1.',
      xai: [
        { name: 'Exhaust Gas Temperature (EGT) Variance', weightPercentage: 40, description: 'EGT reading 48°C above thermal baseline', impactValue: '+48°C', direction: 'increases_risk' as const },
        { name: 'Vibration Peak Harmonics', weightPercentage: 28, description: 'N2 spool vibration spikes at 0.86 IPS', impactValue: '0.86 IPS', direction: 'increases_risk' as const },
        { name: 'Oil Contamination Sensor', weightPercentage: 18, description: 'Particulate concentration elevation registered', impactValue: 'High', direction: 'increases_risk' as const },
        { name: 'Flight Hours Since Overhaul', weightPercentage: 14, description: '4,120 hours accrued', impactValue: '4,120 hrs', direction: 'increases_risk' as const }
      ]
    },
    {
      component: 'Hydraulic' as SubsystemName,
      action: 'Inspect Main System A hydraulic pump seals and bleed air pressure lines at Addis Bole MRO.',
      xai: [
        { name: 'System Pressure Drop', weightPercentage: 44, description: 'Transient pressure drops during flap extension', impactValue: '-310 PSI', direction: 'increases_risk' as const },
        { name: 'Fluid Temperature Thermal Surge', weightPercentage: 30, description: 'Operating temp at upper limit 96°C', impactValue: '96°C', direction: 'increases_risk' as const },
        { name: 'Filter Differential Pressure', weightPercentage: 16, description: 'Clogged filter indicator triggered', impactValue: 'Delta 11 PSI', direction: 'increases_risk' as const },
        { name: 'Actuator Cycle Load', weightPercentage: 10, description: 'Elevated cycle stress in elevator servo', impactValue: '11.8k cycles', direction: 'increases_risk' as const }
      ]
    },
    {
      component: 'Landing Gear' as SubsystemName,
      action: 'Overhaul Main Gear Brake Pack 3 and calibrate gear position transducers.',
      xai: [
        { name: 'Brake Temperature Thermal Spike', weightPercentage: 46, description: 'Post-touchdown brake temp exceeded 375°C at Bole Airport', impactValue: '378°C', direction: 'increases_risk' as const },
        { name: 'Hydraulics Extension Delay', weightPercentage: 24, description: '0.7s gear deployment latency registered', impactValue: '+0.7s', direction: 'increases_risk' as const },
        { name: 'Strut Oleo Pressure Variation', weightPercentage: 18, description: 'Strut pressure drop indicating seal wear', impactValue: '-105 PSI', direction: 'increases_risk' as const },
        { name: 'Tire Wear Sensor Profile', weightPercentage: 12, description: 'Uneven tread wear coefficient detected', impactValue: '16% variance', direction: 'increases_risk' as const }
      ]
    }
  ];

  fleet.forEach((aircraft, aIdx) => {
    for (let p = 0; p < 4; p++) {
      const scenario = failureScenarios[(aIdx + p) % failureScenarios.length];
      const seed = aIdx * 100 + p * 7;

      let failureProbability = 14 + pseudoRandom(seed) * 18;
      let riskLevel: RiskLevel = 'Healthy';
      let remainingUsefulLife = 680 + Math.floor(pseudoRandom(seed + 1) * 1100);

      if (aircraft.riskLevel === 'Critical' && p === 0) {
        failureProbability = 84 + pseudoRandom(seed) * 14;
        riskLevel = 'Critical';
        remainingUsefulLife = 16 + Math.floor(pseudoRandom(seed + 2) * 44);
      } else if (aircraft.riskLevel === 'Warning' && p === 0) {
        failureProbability = 56 + pseudoRandom(seed) * 20;
        riskLevel = 'Warning';
        remainingUsefulLife = 125 + Math.floor(pseudoRandom(seed + 2) * 175);
      }

      failureProbability = Number(failureProbability.toFixed(1));
      const confidenceScore = Number((92 + pseudoRandom(seed + 4) * 7.5).toFixed(1));
      const anomalyScore = Number((failureProbability * 0.94).toFixed(1));

      const failureDate = new Date();
      failureDate.setDate(failureDate.getDate() + Math.ceil(remainingUsefulLife / 24));
      const failureDateStr = failureDate.toISOString().split('T')[0];

      predictions.push({
        id: `PRED-${predIdCounter++}`,
        aircraftId: aircraft.id,
        tailNumber: aircraft.tailNumber,
        model: aircraft.model,
        airline: aircraft.airline,
        component: scenario.component,
        failureProbability,
        remainingUsefulLife,
        confidenceScore,
        predictedFailureDate: failureDateStr,
        recommendedAction: scenario.action,
        riskLevel,
        explainableFeatures: scenario.xai,
        anomalyScore,
        predictionDate: '2026-07-23'
      });
    }
  });

  return predictions;
}

export function generateMaintenanceTasks(fleet: Aircraft[]): MaintenanceTask[] {
  const tasks: MaintenanceTask[] = [];
  let taskIdCounter = 3000;

  const taskTemplates = [
    { component: 'Engine' as SubsystemName, desc: 'Borescope Inspection of GE90 / Trent XWB High-Pressure Turbine Stage 1 & 2', cost: 18500, hours: 8 },
    { component: 'Hydraulic' as SubsystemName, desc: 'Replace Hydraulic Actuator Seals on Flight Control Surfaces', cost: 6200, hours: 4.5 },
    { component: 'Landing Gear' as SubsystemName, desc: 'Main Gear Brake Pack 2 Overhaul & Transducer Calibration', cost: 12400, hours: 6 },
    { component: 'Electrical System' as SubsystemName, desc: 'Integrated Drive Generator (IDG) Oil Flushing & GCU Test', cost: 4800, hours: 3 },
    { component: 'Avionics' as SubsystemName, desc: 'Flight Management Computer (FMC) Core Module Update', cost: 3500, hours: 2 },
    { component: 'Fuel System' as SubsystemName, desc: 'Wing Fuel Tank Boost Pump Filter Replacement', cost: 5100, hours: 3.5 }
  ];

  for (let i = 0; i < 100; i++) {
    const aircraft = fleet[i % fleet.length];
    const template = taskTemplates[i % taskTemplates.length];
    const seed = i * 19;

    let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
    let status: 'Upcoming' | 'In Progress' | 'Completed' | 'Deferred' = 'Upcoming';

    if (i % 4 === 0) status = 'In Progress';
    else if (i % 3 === 0) status = 'Completed';
    else if (i % 11 === 0) status = 'Deferred';

    if (aircraft.riskLevel === 'Critical') priority = 'Critical';
    else if (aircraft.riskLevel === 'Warning') priority = 'High';

    tasks.push({
      id: `MT-${taskIdCounter++}`,
      taskCode: `ET-WO-2026-${1000 + i}`,
      aircraftId: aircraft.id,
      tailNumber: aircraft.tailNumber,
      model: aircraft.model,
      airline: aircraft.airline,
      component: template.component,
      taskDescription: template.desc,
      technician: TECHNICIANS[i % TECHNICIANS.length],
      estimatedCost: template.cost + Math.floor(pseudoRandom(seed) * 1500),
      priority,
      dueDate: `2026-07-${24 + (i % 7)}`,
      status,
      hangarLocation: aircraft.assignedHangar || 'Addis Ababa MRO Hangar 1',
      estimatedDurationHours: template.hours
    });
  }

  return tasks;
}

export function generateFleetAlerts(fleet: Aircraft[]): FleetAlert[] {
  const alerts: FleetAlert[] = [];
  let alertIdCounter = 8000;

  fleet.forEach((aircraft, idx) => {
    if (aircraft.riskLevel === 'Critical') {
      alerts.push({
        id: `ALT-${alertIdCounter++}`,
        aircraftId: aircraft.id,
        tailNumber: aircraft.tailNumber,
        component: 'Engine',
        severity: 'Critical',
        title: `Thermal Spike on Ethiopian Engine 1 (${aircraft.tailNumber})`,
        description: 'Exhaust Gas Temperature exceeded threshold limit (915°C) during climb out of Addis Ababa Bole Airport.',
        date: '2026-07-23',
        timestamp: '12:45:10 UTC',
        acknowledged: false,
        recommendedAction: 'Schedule immediate borescope inspection at Addis MRO Hangar 1 before next dispatch.'
      });
      alerts.push({
        id: `ALT-${alertIdCounter++}`,
        aircraftId: aircraft.id,
        tailNumber: aircraft.tailNumber,
        component: 'Hydraulic',
        severity: 'Warning',
        title: 'System A Hydraulic Pressure Decay Curve',
        description: 'Pressure dropped to 2,460 PSI (Target: 3,000 PSI). Rapid decay curve observed in telemetry stream.',
        date: '2026-07-23',
        timestamp: '11:18:22 UTC',
        acknowledged: true,
        recommendedAction: 'Inspect return line check valve and refill hydraulic fluid reservoir.'
      });
    } else if (aircraft.riskLevel === 'Warning') {
      alerts.push({
        id: `ALT-${alertIdCounter++}`,
        aircraftId: aircraft.id,
        tailNumber: aircraft.tailNumber,
        component: 'Landing Gear',
        severity: 'Warning',
        title: 'Brake Unit 4 Temperature Variance at Bole Airport',
        description: 'Brake Unit 4 temperature 44°C higher than adjacent wheel units after landing on Runway 07L.',
        date: '2026-07-23',
        timestamp: '09:30:05 UTC',
        acknowledged: true,
        recommendedAction: 'Check brake assembly for drag and verify hydraulic return pressure.'
      });
    }
  });

  return alerts;
}

export function generateTimeSeriesSensorData(): TimeSeriesSensorPoint[] {
  const points: TimeSeriesSensorPoint[] = [];
  const now = new Date();

  for (let i = 24; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 3600 * 1000);
    const timeLabel = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const seed = i * 13;

    points.push({
      timestamp: time.toISOString(),
      timeLabel,
      engineTemp: Math.round(625 + Math.sin(i * 0.4) * 45 + (pseudoRandom(seed) - 0.5) * 15),
      oilPressure: Number((55 + Math.cos(i * 0.5) * 4 + (pseudoRandom(seed + 1) - 0.5) * 2).toFixed(1)),
      vibration: Number((0.30 + Math.sin(i * 0.3) * 0.15 + pseudoRandom(seed + 2) * 0.1).toFixed(2)),
      fuelConsumption: Math.round(2350 + Math.sin(i * 0.2) * 350 + pseudoRandom(seed + 3) * 100),
      batteryVoltage: Number((28.2 + Math.sin(i * 0.6) * 0.4 + pseudoRandom(seed + 4) * 0.2).toFixed(1)),
      hydraulicPressure: Math.round(2985 + Math.cos(i * 0.3) * 120 + (pseudoRandom(seed + 5) - 0.5) * 60)
    });
  }

  return points;
}

export function getFleetMetricsSummary(fleet: Aircraft[], predictions: AiPrediction[], tasks: MaintenanceTask[], alerts: FleetAlert[]): FleetMetricsSummary {
  const totalFleetCount = fleet.length;
  const healthyCount = fleet.filter(a => a.riskLevel === 'Healthy').length;
  const warningCount = fleet.filter(a => a.riskLevel === 'Warning').length;
  const criticalCount = fleet.filter(a => a.riskLevel === 'Critical').length;

  const totalHealth = fleet.reduce((acc, curr) => acc + curr.healthScore, 0);
  const overallHealthScore = totalFleetCount > 0 ? Math.round(totalHealth / totalFleetCount) : 0;

  const activeAlerts = alerts.filter(a => a.severity === 'Critical' || a.severity === 'Warning').length;
  const predictionsTodayCount = predictions.length;
  const openWorkOrders = tasks.filter(t => t.status === 'Upcoming' || t.status === 'Deferred').length;
  const inProgressWorkOrders = tasks.filter(t => t.status === 'In Progress').length;
  const completedWorkOrders = tasks.filter(t => t.status === 'Completed').length;
  const maintenanceTasksCount = openWorkOrders + inProgressWorkOrders;
  const criticalMaintenanceCount = tasks.filter(t => t.priority === 'Critical' && t.status !== 'Completed').length;

  const openAircraftSet = new Set(
    tasks.filter(t => t.status === 'Upcoming' || t.status === 'In Progress').map(t => t.aircraftId)
  );
  const aircraftRequiringMaintenance = fleet.filter(
    a => a.aircraftStatus === 'MAINTENANCE' || a.aircraftStatus === 'GROUNDED' || a.healthScore < 80 || openAircraftSet.has(a.id)
  ).length;

  return {
    overallHealthScore,
    totalFleetCount,
    healthyCount,
    warningCount,
    criticalCount,
    aircraftRequiringMaintenance,
    activeAlerts,
    predictionsTodayCount,
    maintenanceTasksCount,
    totalWorkOrders: tasks.length,
    openWorkOrders,
    inProgressWorkOrders,
    completedWorkOrders,
    criticalMaintenanceCount,
    fleetAvailabilityPercent: totalFleetCount > 0
      ? Number((((totalFleetCount - criticalCount) / totalFleetCount) * 100).toFixed(1))
      : 100,
    predictionAccuracyPercent: 98.7
  };
}
