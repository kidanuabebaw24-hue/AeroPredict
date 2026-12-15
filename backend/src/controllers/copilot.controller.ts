/**
 * AeroCopilot API Controller
 * ==========================
 * Provides AI-ready contextual responses about aircraft health.
 *
 * Current implementation: deterministic rule-based context builder.
 * Future: replace `generateCopilotResponse()` with an LLM API call
 *         (e.g. OpenAI, Anthropic, or local Ollama) while keeping
 *         the context assembly logic unchanged.
 */

import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { findAircraftById } from '../repositories/aircraft.repository';
import { getLatestReading, getSensorTrends } from '../repositories/sensor.repository';
import { runPrediction } from '../services/predictionService';
import { calculateHealth, scoreToRiskLevel } from '../services/healthService';
import { NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { MOCK_ALERTS, MOCK_PREDICTIONS, MOCK_MAINTENANCE } from '../data/mockData';

interface CopilotQuery {
  aircraftId: string;
  question: string;
}

export async function copilotQuery(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { aircraftId, question } = req.body as CopilotQuery;

    const aircraft = await findAircraftById(aircraftId);
    if (!aircraft) throw new NotFoundError('Aircraft');

    // ── Gather context ──────────────────────────────────────
    const [latest, trends, recentAlerts, recentPredictions, maintenanceHistory] = await Promise.all([
      getLatestReading(aircraft.id),
      getSensorTrends(aircraft.id, 30),
      withDb(() => prisma.alert.findMany({
        where: { aircraftId: aircraft.id, status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      })).catch(() => MOCK_ALERTS.filter(a => a.aircraftId === aircraft.id).slice(0, 5)),
      withDb(() => prisma.prediction.findMany({
        where: { aircraftId: aircraft.id },
        orderBy: { createdAt: 'desc' },
        take: 3,
      })).catch(() => MOCK_PREDICTIONS.filter(p => p.aircraftId === aircraft.id).slice(0, 3)),
      withDb(() => prisma.maintenanceRecord.findMany({
        where: { aircraftId: aircraft.id },
        orderBy: { scheduledDate: 'desc' },
        take: 3,
      })).catch(() => MOCK_MAINTENANCE.filter(m => m.aircraftId === aircraft.id).slice(0, 3)),
    ]);

    const health = latest
      ? calculateHealth({
          engineTemperature: latest.engineTemperature,
          oilPressure: latest.oilPressure,
          engineVibration: latest.engineVibration,
          batteryVoltage: latest.batteryVoltage,
          hydraulicPressure: latest.hydraulicPressure,
        })
      : { score: aircraft.healthScore, status: 'HEALTHY' as const, contributions: [] };

    const predResult = latest
      ? runPrediction({
          aircraftId: aircraft.id,
          engineTemperature: latest.engineTemperature ?? 87,
          oilPressure: latest.oilPressure ?? 45,
          engineVibration: latest.engineVibration ?? 0.25,
          batteryVoltage: latest.batteryVoltage ?? 28,
          hydraulicPressure: latest.hydraulicPressure ?? 3000,
          fuelFlow: latest.fuelFlow ?? 2400,
        })
      : null;

    // ── Build structured context (passed to LLM in future) ──
    const context = {
      aircraft: {
        id: aircraft.registration,
        tailNumber: aircraft.tailNumber,
        model: aircraft.model,
        healthScore: health.score,
        healthStatus: health.status,
        riskLevel: scoreToRiskLevel(health.score),
      },
      latestSensors: latest
        ? {
            engineTemperature: latest.engineTemperature,
            oilPressure: latest.oilPressure,
            engineVibration: latest.engineVibration,
            batteryVoltage: latest.batteryVoltage,
            hydraulicPressure: latest.hydraulicPressure,
            fuelFlow: latest.fuelFlow,
            timestamp: latest.timestamp,
          }
        : null,
      trends: trends
        ? {
            engineTemperature: trends.trends.engineTemperature,
            oilPressure: trends.trends.oilPressure,
            vibration: trends.trends.engineVibration,
            battery: trends.trends.batteryVoltage,
            hydraulic: trends.trends.hydraulicPressure,
          }
        : null,
      activeAlerts: (recentAlerts as any[]).map(a => ({
        severity: a.severity,
        title: a.title ?? a.message ?? 'Alert',
        message: a.message,
        sensor: a.sensorName ?? a.type ?? '',
        value: a.sensorValue ?? '',
      })),
      latestPrediction: predResult
        ? {
            riskScore: predResult.riskScore,
            riskLevel: predResult.riskLevel,
            failureType: predResult.failureType,
            confidence: predResult.confidence,
            estimatedRemainingHours: predResult.estimatedRemainingHours,
            explanation: predResult.explanation,
            recommendedAction: predResult.recommendedAction,
          }
        : null,
      maintenanceHistory: (maintenanceHistory as any[]).map(m => ({
        type: m.maintenanceType ?? m.type ?? 'SCHEDULED',
        description: m.description ?? m.title ?? '',
        status: m.status,
        scheduledDate: m.scheduledDate,
        priority: m.priority ?? 'MEDIUM',
      })),
    };

    // ── Generate response (rule-based — swap for LLM here) ──
    const answer = generateCopilotResponse(question, context);

    sendSuccess(res, {
      aircraftId: aircraft.registration,
      question,
      answer,
      context,
      modelVersion: 'copilot-rule-based-v1',
      // NOTE: Set modelVersion to 'gpt-4o' / 'claude-3.5-sonnet' when LLM is integrated
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

// ─── Rule-Based Response Generator ───────────────────────────
// Replace this function body with: `return await llmClient.chat(question, context)`

function generateCopilotResponse(question: string, ctx: CopilotContext): string {
  const q = question.toLowerCase();
  const ac = ctx.aircraft;
  const pred = ctx.latestPrediction;
  const alerts = ctx.activeAlerts;

  // Why is X at high risk?
  if (q.includes('risk') || q.includes('why') || q.includes('high')) {
    if (!pred || pred.riskScore < 20) {
      return `Aircraft ${ac.id} (${ac.model}) is currently in ${ac.healthStatus} condition with a health score of ${ac.healthScore}/100. No significant failure risk detected. All monitored parameters are within normal operating ranges.`;
    }
    const reasons = pred.explanation.join('. ');
    return `Aircraft ${ac.id} (${ac.model}) is at ${pred.riskLevel} risk (score: ${pred.riskScore}/100) due to: ${reasons}. Predicted failure type: ${pred.failureType}. Estimated remaining useful life: ${pred.estimatedRemainingHours} flight hours. Recommended action: ${pred.recommendedAction}.`;
  }

  // Alerts
  if (q.includes('alert') || q.includes('warning')) {
    if (alerts.length === 0) return `No active alerts for aircraft ${ac.id}.`;
    const list = alerts.map((a: { severity: string; title: string; message: string }) => `[${a.severity}] ${a.title}: ${a.message}`).join(' | ');
    return `Aircraft ${ac.id} has ${alerts.length} active alert(s): ${list}`;
  }

  // Health / status
  if (q.includes('health') || q.includes('status') || q.includes('condition')) {
    return `Aircraft ${ac.id} health score: ${ac.healthScore}/100 (${ac.riskLevel}). ${
      ctx.latestSensors
        ? `Latest readings — Engine Temp: ${ctx.latestSensors.engineTemperature?.toFixed(1)}°C, Oil Pressure: ${ctx.latestSensors.oilPressure?.toFixed(1)} PSI, Vibration: ${ctx.latestSensors.engineVibration?.toFixed(3)} g.`
        : 'No sensor data available.'
    }`;
  }

  // Prediction / RUL
  if (q.includes('predict') || q.includes('rul') || q.includes('remaining') || q.includes('life')) {
    if (!pred) return `No active predictions for aircraft ${ac.id}.`;
    return `Prediction for ${ac.id}: ${pred.failureType} risk at ${pred.riskScore}% with ${pred.confidence}% confidence. Estimated remaining useful life: ${pred.estimatedRemainingHours} hours. ${pred.recommendedAction}`;
  }

  // Maintenance
  if (q.includes('maintenance') || q.includes('repair') || q.includes('hangar')) {
    const tasks = ctx.maintenanceHistory;
    if (tasks.length === 0) return `No maintenance records found for aircraft ${ac.id}.`;
    return `Latest maintenance for ${ac.id}: ${tasks[0].description} (${tasks[0].status}, Priority: ${tasks[0].priority}, Scheduled: ${new Date(tasks[0].scheduledDate).toLocaleDateString()}).`;
  }

  // Default
  return `Aircraft ${ac.id} (${ac.model}) — Health: ${ac.healthScore}/100, Status: ${ac.healthStatus}. ${pred ? `Current risk: ${pred.failureType} (${pred.riskLevel}, score ${pred.riskScore}). ` : ''}Active alerts: ${alerts.length}. Ask me about risk, alerts, predictions, health, or maintenance for more details.`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CopilotContext = any;
