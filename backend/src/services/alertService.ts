/**
 * Alert Engine
 * Evaluates incoming telemetry against thresholds and persists alerts.
 * Deduplicates: won't create a new OPEN alert if one already exists for the same sensor + aircraft.
 */

import { AlertSeverity } from '@prisma/client';
import { prisma, withDb } from '../config/prisma';
import { AlertInput } from '../types';
import { logger } from '../utils/logger';
import { SENSOR_THRESHOLDS } from './healthService';
import { normalizeSubsystemCategory } from '../utils/subsystems';

export interface AlertCheckInput {
  aircraftId: string;
  componentId?: string;
  engineTemperature?: number | null;
  oilPressure?: number | null;
  engineVibration?: number | null;
  batteryVoltage?: number | null;
  hydraulicPressure?: number | null;
}

/**
 * Evaluates sensor readings and creates alerts if thresholds are breached.
 * Returns created alert IDs.
 */
export async function checkAndCreateAlerts(input: AlertCheckInput): Promise<string[]> {
  const checks = buildAlertChecks(input);
  const createdIds: string[] = [];

  for (const check of checks) {
    if (!check.triggered) continue;

    try {
      // Deduplicate: skip if an OPEN alert for this sensor+aircraft already exists
      const existing = await withDb(() => prisma.alert.findFirst({
        where: {
          aircraftId: input.aircraftId,
          sensorName: check.sensorName,
          status: { in: ['OPEN', 'ACKNOWLEDGED'] },
          severity: check.severity as AlertSeverity,
        },
      }));

      if (existing) continue;

      const subsystemCategory = normalizeSubsystemCategory(check.sensorName) || 'Engine';
      const alert = await withDb(() => prisma.alert.create({
        data: {
          aircraftId: input.aircraftId,
          componentId: input.componentId,
          subsystemCategory,
          type: 'SENSOR_THRESHOLD',
          severity: check.severity as AlertSeverity,
          title: check.title,
          message: check.message,
          sensorValue: check.sensorValue,
          threshold: check.threshold,
          sensorName: check.sensorName,
          status: 'OPEN',
        },
      }));
      createdIds.push(alert.id);
      logger.warn(`Alert created: [${check.severity}] ${check.title}`, {
        aircraftId: input.aircraftId,
        alertId: alert.id,
      });
    } catch {
      // DB unavailable — skip alert persistence, simulation continues
    }
  }

  return createdIds;
}

// ─── Alert Check Builders ─────────────────────────────────────

interface AlertCheck {
  triggered: boolean;
  severity: 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  sensorValue: number;
  threshold: number;
  sensorName: string;
}

function buildAlertChecks(input: AlertCheckInput): AlertCheck[] {
  const checks: AlertCheck[] = [];
  const t = SENSOR_THRESHOLDS;

  if (input.engineTemperature != null) {
    const v = input.engineTemperature;
    if (v >= t.engineTemperature.criticalHigh) {
      checks.push({ triggered: true, severity: 'CRITICAL', sensorName: 'engineTemperature', sensorValue: v, threshold: t.engineTemperature.criticalHigh, title: 'Engine Temperature Critical', message: `Engine temperature ${v.toFixed(1)}°C exceeds critical limit of ${t.engineTemperature.criticalHigh}°C. Immediate inspection required.` });
    } else if (v >= t.engineTemperature.warnHigh) {
      checks.push({ triggered: true, severity: 'WARNING', sensorName: 'engineTemperature', sensorValue: v, threshold: t.engineTemperature.warnHigh, title: 'Engine Temperature Warning', message: `Engine temperature ${v.toFixed(1)}°C above warning threshold (${t.engineTemperature.warnHigh}°C).` });
    }
  }

  if (input.oilPressure != null) {
    const v = input.oilPressure;
    if (v <= t.oilPressure.criticalLow) {
      checks.push({ triggered: true, severity: 'CRITICAL', sensorName: 'oilPressure', sensorValue: v, threshold: t.oilPressure.criticalLow, title: 'Oil Pressure Critical', message: `Oil pressure ${v.toFixed(1)} PSI critically low (threshold: ${t.oilPressure.criticalLow} PSI). Risk of engine damage.` });
    } else if (v <= t.oilPressure.warnLow) {
      checks.push({ triggered: true, severity: 'WARNING', sensorName: 'oilPressure', sensorValue: v, threshold: t.oilPressure.warnLow, title: 'Oil Pressure Warning', message: `Oil pressure ${v.toFixed(1)} PSI below normal range (${t.oilPressure.warnLow} PSI).` });
    }
  }

  if (input.engineVibration != null) {
    const v = input.engineVibration;
    if (v >= t.engineVibration.criticalHigh) {
      checks.push({ triggered: true, severity: 'CRITICAL', sensorName: 'engineVibration', sensorValue: v, threshold: t.engineVibration.criticalHigh, title: 'Engine Vibration Critical', message: `Engine vibration ${v.toFixed(3)} g exceeds critical threshold (${t.engineVibration.criticalHigh} g). Bearing failure risk.` });
    } else if (v >= t.engineVibration.warnHigh) {
      checks.push({ triggered: true, severity: 'WARNING', sensorName: 'engineVibration', sensorValue: v, threshold: t.engineVibration.warnHigh, title: 'Engine Vibration Warning', message: `Engine vibration ${v.toFixed(3)} g above warning threshold (${t.engineVibration.warnHigh} g).` });
    }
  }

  if (input.batteryVoltage != null) {
    const v = input.batteryVoltage;
    if (v <= t.batteryVoltage.criticalLow) {
      checks.push({ triggered: true, severity: 'CRITICAL', sensorName: 'batteryVoltage', sensorValue: v, threshold: t.batteryVoltage.criticalLow, title: 'Battery Voltage Critical', message: `Battery voltage ${v.toFixed(1)} V critically low (threshold: ${t.batteryVoltage.criticalLow} V).` });
    } else if (v <= t.batteryVoltage.warnLow) {
      checks.push({ triggered: true, severity: 'WARNING', sensorName: 'batteryVoltage', sensorValue: v, threshold: t.batteryVoltage.warnLow, title: 'Battery Voltage Warning', message: `Battery voltage ${v.toFixed(1)} V below normal range (${t.batteryVoltage.warnLow} V).` });
    }
  }

  if (input.hydraulicPressure != null) {
    const v = input.hydraulicPressure;
    if (v <= t.hydraulicPressure.criticalLow) {
      checks.push({ triggered: true, severity: 'CRITICAL', sensorName: 'hydraulicPressure', sensorValue: v, threshold: t.hydraulicPressure.criticalLow, title: 'Hydraulic Pressure Critical', message: `Hydraulic pressure ${v.toFixed(0)} PSI critically low (threshold: ${t.hydraulicPressure.criticalLow} PSI). Flight control risk.` });
    } else if (v <= t.hydraulicPressure.warnLow) {
      checks.push({ triggered: true, severity: 'WARNING', sensorName: 'hydraulicPressure', sensorValue: v, threshold: t.hydraulicPressure.warnLow, title: 'Hydraulic Pressure Warning', message: `Hydraulic pressure ${v.toFixed(0)} PSI below normal range (${t.hydraulicPressure.warnLow} PSI).` });
    }
  }

  return checks;
}
