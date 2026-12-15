/**
 * AeroPredict AI - Database Seed
 * SKYHigh Innovation Challenge 2026 - Research Prototype
 *
 * NOTE: All aircraft are FICTIONAL prototype identifiers.
 * This is simulated/research data — NOT real airline operational data.
 */

import { PrismaClient, AircraftStatus, ComponentStatus, MaintenancePriority, MaintenanceStatus, MaintenanceType, SimulationScenarioType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PROTOTYPE_AIRCRAFT = [
  {
    registration: 'AP-001',
    tailNumber: 'PT-A001',
    name: 'Prototype Alpha',
    model: 'A350-900',
    manufacturer: 'Airbus',
    airline: 'AeroPredict Research Fleet',
    serialNumber: 'SIM-MSN-0001',
    yearOfManufacture: 2020,
    totalFlightHours: 12480,
    totalFlightCycles: 5240,
    healthScore: 92,
    status: AircraftStatus.ACTIVE,
    assignedHangar: 'Simulation Hangar A',
    imageUrl: '/ethiopian-a350.jpg',
  },
  {
    registration: 'AP-002',
    tailNumber: 'PT-A002',
    name: 'Prototype Bravo',
    model: 'B777-200LR',
    manufacturer: 'Boeing',
    airline: 'AeroPredict Research Fleet',
    serialNumber: 'SIM-MSN-0002',
    yearOfManufacture: 2019,
    totalFlightHours: 18960,
    totalFlightCycles: 7920,
    healthScore: 78,
    status: AircraftStatus.ACTIVE,
    assignedHangar: 'Simulation Hangar B',
    imageUrl: '/ethiopian-b777.jpg',
  },
  {
    registration: 'AP-003',
    tailNumber: 'PT-A003',
    name: 'Prototype Charlie',
    model: 'B787-9',
    manufacturer: 'Boeing',
    airline: 'AeroPredict Research Fleet',
    serialNumber: 'SIM-MSN-0003',
    yearOfManufacture: 2021,
    totalFlightHours: 8640,
    totalFlightCycles: 3620,
    healthScore: 85,
    status: AircraftStatus.ACTIVE,
    assignedHangar: 'Simulation Hangar A',
    imageUrl: '/ethiopian-a350.jpg',
  },
  {
    registration: 'AP-004',
    tailNumber: 'PT-A004',
    name: 'Prototype Delta',
    model: 'B737 MAX 8',
    manufacturer: 'Boeing',
    airline: 'AeroPredict Research Fleet',
    serialNumber: 'SIM-MSN-0004',
    yearOfManufacture: 2022,
    totalFlightHours: 5200,
    totalFlightCycles: 2870,
    healthScore: 96,
    status: AircraftStatus.ACTIVE,
    assignedHangar: 'Simulation Hangar C',
    imageUrl: '/ethiopian-b777.jpg',
  },
  {
    registration: 'AP-005',
    tailNumber: 'PT-A005',
    name: 'Prototype Echo',
    model: 'A350-900',
    manufacturer: 'Airbus',
    airline: 'AeroPredict Research Fleet',
    serialNumber: 'SIM-MSN-0005',
    yearOfManufacture: 2018,
    totalFlightHours: 24300,
    totalFlightCycles: 10120,
    healthScore: 61,
    status: AircraftStatus.MAINTENANCE,
    assignedHangar: 'Simulation Hangar D',
    imageUrl: '/ethiopian-a350.jpg',
  },
];

const COMPONENT_TEMPLATES = [
  { name: 'Engine 1',          type: 'ENGINE',        partPrefix: 'ENG-1' },
  { name: 'Engine 2',          type: 'ENGINE',        partPrefix: 'ENG-2' },
  { name: 'Hydraulic System',  type: 'HYDRAULIC',     partPrefix: 'HYD-1' },
  { name: 'Fuel System',       type: 'FUEL',          partPrefix: 'FUEL-1' },
  { name: 'Electrical System', type: 'ELECTRICAL',    partPrefix: 'ELEC-1' },
  { name: 'Landing Gear',      type: 'LANDING_GEAR',  partPrefix: 'LG-1' },
  { name: 'Avionics',          type: 'AVIONICS',      partPrefix: 'AVI-1' },
  { name: 'Battery',           type: 'BATTERY',       partPrefix: 'BAT-1' },
];

const SIMULATION_SCENARIOS = [
  {
    name: 'Normal Flight',
    type: SimulationScenarioType.NORMAL_FLIGHT,
    description: 'Simulates standard flight operations with all systems in nominal condition.',
    parameters: {
      engineTemp: { base: 87, range: 5, trend: 0 },
      oilPressure: { base: 45, range: 5, trend: 0 },
      vibration: { base: 0.25, range: 0.1, trend: 0 },
      batteryVoltage: { base: 28.0, range: 1.0, trend: 0 },
      hydraulicPressure: { base: 3000, range: 200, trend: 0 },
    },
  },
  {
    name: 'Engine Bearing Degradation',
    type: SimulationScenarioType.ENGINE_BEARING_DEGRADATION,
    description: 'Simulates progressive mechanical bearing wear with increasing vibration, rising temperature, and dropping oil pressure.',
    parameters: {
      engineTemp: { base: 85, range: 2, trend: 0.5 },
      oilPressure: { base: 45, range: 1, trend: -0.35 },
      vibration: { base: 0.20, range: 0.02, trend: 0.014 },
      batteryVoltage: { base: 28.0, range: 0.3, trend: 0 },
      hydraulicPressure: { base: 3000, range: 100, trend: 0 },
    },
  },
  {
    name: 'Hydraulic Leak',
    type: SimulationScenarioType.HYDRAULIC_LEAK,
    description: 'Simulates a slow hydraulic fluid leak causing system pressure to drop over time.',
    parameters: {
      engineTemp: { base: 87, range: 3, trend: 0 },
      oilPressure: { base: 45, range: 2, trend: 0 },
      vibration: { base: 0.25, range: 0.05, trend: 0 },
      batteryVoltage: { base: 28.0, range: 0.3, trend: 0 },
      hydraulicPressure: { base: 3000, range: 50, trend: -16 },
    },
  },
  {
    name: 'Battery Degradation',
    type: SimulationScenarioType.BATTERY_DEGRADATION,
    description: 'Simulates gradual battery capacity loss with decreasing voltage over time.',
    parameters: {
      engineTemp: { base: 87, range: 3, trend: 0 },
      oilPressure: { base: 45, range: 2, trend: 0 },
      vibration: { base: 0.25, range: 0.05, trend: 0 },
      batteryVoltage: { base: 28.2, range: 0.1, trend: -0.06 },
      hydraulicPressure: { base: 3000, range: 100, trend: 0 },
    },
  },
  {
    name: 'Fuel System Degradation',
    type: SimulationScenarioType.FUEL_SYSTEM_DEGRADATION,
    description: 'Simulates unstable fuel delivery with erratic fuel flow and a gradual rise in engine temperature.',
    parameters: {
      engineTemp: { base: 87, range: 2, trend: 0.2 },
      oilPressure: { base: 45, range: 2, trend: 0 },
      vibration: { base: 0.25, range: 0.05, trend: 0 },
      batteryVoltage: { base: 28.0, range: 0.3, trend: 0 },
      hydraulicPressure: { base: 3000, range: 100, trend: 0 },
      fuelFlowInstability: true,
    },
  },
  {
    name: 'Engine Overheating',
    type: SimulationScenarioType.ENGINE_OVERHEATING,
    description: 'Simulates a thermal runaway event with rapidly increasing engine temperature.',
    parameters: {
      engineTemp: { base: 88, range: 2, trend: 0.9 },
      oilPressure: { base: 44, range: 2, trend: -0.1 },
      vibration: { base: 0.28, range: 0.04, trend: 0.004 },
      batteryVoltage: { base: 28.0, range: 0.3, trend: 0 },
      hydraulicPressure: { base: 3000, range: 100, trend: 0 },
    },
  },
];

async function main() {
  console.log('🌱 Seeding AeroPredict database...');
  console.log('⚠️  NOTE: All data is SIMULATED/RESEARCH data for SKYHigh Innovation Challenge 2026');

  // ── Users ──────────────────────────────────────────────────
  console.log('\n👤 Creating users...');
  const passwordHash = await bcrypt.hash('AeroPredict2026!', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@aeropredict.dev' },
    update: {},
    create: {
      email: 'admin@aeropredict.dev',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'engineer@aeropredict.dev' },
    update: {},
    create: {
      email: 'engineer@aeropredict.dev',
      passwordHash,
      firstName: 'Lead',
      lastName: 'Engineer',
      role: 'ENGINEER',
    },
  });

  await prisma.user.upsert({
    where: { email: 'technician@aeropredict.dev' },
    update: {},
    create: {
      email: 'technician@aeropredict.dev',
      passwordHash,
      firstName: 'Field',
      lastName: 'Technician',
      role: 'TECHNICIAN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'viewer@aeropredict.dev' },
    update: {},
    create: {
      email: 'viewer@aeropredict.dev',
      passwordHash,
      firstName: 'Operations',
      lastName: 'Viewer',
      role: 'VIEWER',
    },
  });

  console.log('✅ Users created');

  // ── Simulation Scenarios ───────────────────────────────────
  console.log('\n🎮 Creating simulation scenarios...');
  for (const scenario of SIMULATION_SCENARIOS) {
    await prisma.simulationScenario.upsert({
      where: { type: scenario.type },
      update: { description: scenario.description, parameters: scenario.parameters },
      create: scenario,
    });
  }
  console.log('✅ Simulation scenarios created');

  // ── Aircraft + Components + Initial Data ──────────────────
  console.log('\n✈️  Creating prototype aircraft...');

  for (let i = 0; i < PROTOTYPE_AIRCRAFT.length; i++) {
    const aircraftData = PROTOTYPE_AIRCRAFT[i];

    const aircraft = await prisma.aircraft.upsert({
      where: { registration: aircraftData.registration },
      update: {
        healthScore: aircraftData.healthScore,
        status: aircraftData.status,
        totalFlightHours: aircraftData.totalFlightHours,
        totalFlightCycles: aircraftData.totalFlightCycles,
      },
      create: aircraftData,
    });

    console.log(`  ✈️  ${aircraft.registration} (${aircraft.model}) - ${aircraft.name}`);

    // ── Components ──────────────────────────────────────────
    for (let j = 0; j < COMPONENT_TEMPLATES.length; j++) {
      const tmpl = COMPONENT_TEMPLATES[j];
      const compSerial = `${tmpl.partPrefix}-${aircraftData.registration}-${j + 1}`;

      // Vary health slightly per aircraft/component
      const seed = (i + 1) * 100 + (j + 1) * 7;
      const pseudoRand = Math.abs(Math.sin(seed)) ;
      let healthScore = aircraftData.healthScore + (pseudoRand - 0.5) * 14;
      healthScore = Math.max(40, Math.min(99, Math.round(healthScore)));

      let status: ComponentStatus = 'NORMAL';
      if (healthScore < 55) status = 'CRITICAL';
      else if (healthScore < 75) status = 'DEGRADED';

      const existing = await prisma.aircraftComponent.findFirst({
        where: { aircraftId: aircraft.id, name: tmpl.name },
      });

      if (!existing) {
        await prisma.aircraftComponent.create({
          data: {
            aircraftId: aircraft.id,
            name: tmpl.name,
            type: tmpl.type,
            status,
            healthScore,
            installationDate: new Date(`${aircraftData.yearOfManufacture}-06-15`),
            lastMaintenanceDate: new Date('2026-05-20'),
            nextMaintenanceDate: new Date('2026-09-20'),
            totalOperatingHours: aircraftData.totalFlightHours * (0.85 + pseudoRand * 0.15),
            partNumber: `${tmpl.partPrefix}-PN-${1000 + j}`,
            serialNumber: compSerial,
          },
        });
      }
    }

    // ── Initial Sensor Readings (last 5 ticks of NORMAL_FLIGHT) ──
    const components = await prisma.aircraftComponent.findMany({
      where: { aircraftId: aircraft.id },
    });
    const engine1 = components.find(c => c.name === 'Engine 1');

    for (let tick = 5; tick >= 1; tick--) {
      const tsOffset = tick * 60 * 1000; // 1 tick = 1 minute ago
      const noise = (Math.sin(tick * 3.7 + i) * 0.5);
      await prisma.sensorReading.create({
        data: {
          aircraftId: aircraft.id,
          componentId: engine1?.id,
          timestamp: new Date(Date.now() - tsOffset),
          engineTemperature: 87 + noise * 2,
          oilPressure: 45 + noise * 1.5,
          engineVibration: 0.25 + noise * 0.05,
          fuelFlow: 2400 + noise * 80,
          batteryVoltage: 28.0 + noise * 0.2,
          hydraulicPressure: 3000 + noise * 60,
          altitude: 35000,
          airspeed: 480,
          outsideTemperature: -55,
          flightHours: aircraftData.totalFlightHours + tick * 0.017,
          flightCycles: aircraftData.totalFlightCycles,
          scenarioType: 'NORMAL_FLIGHT',
        },
      });
    }

    // ── Initial Maintenance Records ──────────────────────────
    const priorities: MaintenancePriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const priority = priorities[Math.min(i, 3)];

    const existingMaint = await prisma.maintenanceRecord.findFirst({
      where: { aircraftId: aircraft.id },
    });

    if (!existingMaint) {
      await prisma.maintenanceRecord.create({
        data: {
          aircraftId: aircraft.id,
          maintenanceType: MaintenanceType.SCHEDULED,
          description: `Routine ${aircraftData.model} ${i === 4 ? 'C-Check' : 'A-Check'} inspection`,
          technician: 'Research MRO Team',
          priority,
          status: i === 4 ? MaintenanceStatus.IN_PROGRESS : MaintenanceStatus.PENDING,
          scheduledDate: new Date('2026-09-01'),
          estimatedHours: i === 4 ? 120 : 8,
          estimatedCost: i === 4 ? 185000 : 12500,
          hangarLocation: aircraftData.assignedHangar ?? 'Simulation Hangar A',
          taskCode: `WO-SIM-2026-${1000 + i}`,
        },
      });
    }
  }

  console.log('\n✅ Seed complete!');
  console.log('\n📋 Default credentials:');
  console.log('  admin@aeropredict.dev     / AeroPredict2026!  (ADMIN)');
  console.log('  engineer@aeropredict.dev  / AeroPredict2026!  (ENGINEER)');
  console.log('  technician@aeropredict.dev/ AeroPredict2026!  (TECHNICIAN)');
  console.log('  viewer@aeropredict.dev    / AeroPredict2026!  (VIEWER)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
