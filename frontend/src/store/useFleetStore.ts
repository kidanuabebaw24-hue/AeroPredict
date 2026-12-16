import { create } from 'zustand';
import {
  Aircraft,
  AircraftModel,
  AirlineName,
  AiPrediction,
  AppNotification,
  AuditLogEntry,
  FleetAlert,
  FleetMetricsSummary,
  MaintenanceTask,
  PendingWorkOrderDraft,
  ReliabilityAnalyticsData,
  RiskLevel,
  SensorRecord,
  SubsystemName,
  TimeSeriesSensorPoint,
} from '../types/fleet';
import {
  generateAircraftFleet,
  generateAiPredictions,
  generateFleetAlerts,
  generateMaintenanceTasks,
  generateSensorRecords,
  generateTimeSeriesSensorData,
  getFleetMetricsSummary,
} from '../mock/generator';
import aircraftApi from '../api/aircraftApi';
import dashboardApi from '../api/dashboardApi';
import predictionApi from '../api/predictionApi';
import alertApi from '../api/alertApi';
import maintenanceApi from '../api/maintenanceApi';
import telemetryApi from '../api/telemetryApi';
import simulationApi from '../api/simulationApi';
import analyticsApi from '../api/analyticsApi';
import notificationApi from '../api/notificationApi';
import auditApi from '../api/auditApi';
import {
  mapBackendAircraftToFrontend,
  mapBackendAlertToFrontend,
  mapBackendMaintenanceToFrontend,
  mapBackendOverviewToFrontend,
  mapBackendPredictionToFrontend,
  mapBackendSensorReadingToTimeSeries,
  subsystemsMatch,
} from '../api/adapters';
import { TelemetryUpdatePayload } from '../hooks/useTelemetrySocket';

function upsertById<T extends { id: string }>(items: T[], item: T, prepend = true): T[] {
  const exists = items.some((x) => x.id === item.id);
  if (exists) {
    return items.map((x) => (x.id === item.id ? { ...x, ...item } : x));
  }
  return prepend ? [item, ...items] : [...items, item];
}

function mapFrontendStatusToBackend(status: MaintenanceTask['status'] | string): string {
  if (status === 'In Progress' || status === 'IN_PROGRESS') return 'IN_PROGRESS';
  if (status === 'Completed' || status === 'COMPLETED' || status === 'CLOSED') return 'COMPLETED';
  if (status === 'Deferred' || status === 'DEFERRED') return 'DEFERRED';
  return 'PENDING';
}

interface FleetState {
  // Data sets
  fleet: Aircraft[];
  sensors: SensorRecord[];
  predictions: AiPrediction[];
  maintenanceTasks: MaintenanceTask[];
  alerts: FleetAlert[];
  notifications: AppNotification[];
  auditLogs: AuditLogEntry[];
  reliabilityAnalytics: ReliabilityAnalyticsData | null;
  timeSeriesData: TimeSeriesSensorPoint[];
  metrics: FleetMetricsSummary;

  // Selected State
  selectedAircraftId: string;
  selectedSubsystem: string | null;
  pendingWorkOrderDraft: PendingWorkOrderDraft | null;

  // Filter State
  searchQuery: string;
  selectedModelFilter: AircraftModel | 'ALL';
  selectedRiskFilter: RiskLevel | 'ALL';
  selectedAirlineFilter: AirlineName | 'ALL';

  // Live simulation state
  isLiveSimulating: boolean;
  activeSessionId: string | null;

  // Loading / Error state
  isLoading: boolean;
  isBackendConnected: boolean;
  error: string | null;

  // Actions
  setSelectedAircraftId: (id: string) => void;
  setSelectedSubsystem: (sub: string | null) => void;
  setPendingWorkOrderDraft: (draft: PendingWorkOrderDraft | null) => void;
  setSearchQuery: (query: string) => void;
  setFilterModel: (model: AircraftModel | 'ALL') => void;
  setFilterRisk: (risk: RiskLevel | 'ALL') => void;
  setFilterAirline: (airline: AirlineName | 'ALL') => void;

  // Async API actions
  fetchFleetData: () => Promise<void>;
  fetchAircraftDetails: (id: string) => Promise<void>;
  refreshDashboardOverview: () => Promise<void>;
  refreshAnalyticsAndAudit: () => Promise<void>;
  acknowledgeAlert: (alertId: string) => Promise<void>;
  resolveAlert: (alertId: string) => Promise<void>;
  addMaintenanceTask: (
    task: Omit<MaintenanceTask, 'id' | 'taskCode'> & { maintenanceType?: string }
  ) => Promise<MaintenanceTask | null>;
  updateMaintenanceTask: (
    id: string,
    updates: {
      component?: SubsystemName;
      componentId?: string;
      taskDescription?: string;
      recommendedAction?: string;
      technician?: string;
      priority?: MaintenanceTask['priority'];
      status?: MaintenanceTask['status'] | string;
      dueDate?: string;
      estimatedCost?: number;
      estimatedDurationHours?: number;
      hangarLocation?: string;
      notes?: string;
      resolveAlert?: boolean;
      predictionMaintenanceStatus?: string;
    }
  ) => Promise<MaintenanceTask | null>;
  updateMaintenanceStatus: (
    id: string,
    status: MaintenanceTask['status'] | string,
    options?: { resolveAlert?: boolean; notes?: string; predictionMaintenanceStatus?: string }
  ) => Promise<MaintenanceTask | null>;
  runAircraftPrediction: (aircraftId: string) => Promise<void>;
  updatePredictionMaintenanceStatus: (predictionId: string, maintenanceStatus: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  toggleLiveSimulation: () => void;
  startSimulation: (aircraftId: string, scenario: string, speed?: number) => Promise<void>;
  stopSimulation: (sessionId?: string) => Promise<void>;

  // Socket Telemetry & Sync handlers
  handleSocketTelemetry: (payload: TelemetryUpdatePayload) => void;
  handleSyncWorkOrder: (record: any) => void;
  handleSyncPrediction: (pred: any) => void;
  handleSyncAlert: (alert: any) => void;
  handleSyncAircraft: (ac: any) => void;
  handleSyncNotification: (notif: any) => void;
}

// Initial fallback datasets (used until backend responds)
const initialFleet = generateAircraftFleet();
const initialSensors = generateSensorRecords(initialFleet);
const initialPredictions = generateAiPredictions(initialFleet);
const initialTasks = generateMaintenanceTasks(initialFleet);
const initialAlerts = generateFleetAlerts(initialFleet);
const initialTimeSeries = generateTimeSeriesSensorData();
const initialMetrics = getFleetMetricsSummary(initialFleet, initialPredictions, initialTasks, initialAlerts);

// Throttle 5,000-record sensor table updates to keep UI controls responsive during high-speed simulations
let lastSensorSyncTimestamp = 0;
const SENSOR_SYNC_INTERVAL_MS = 1500;

export const useFleetStore = create<FleetState>((set, get) => ({
  fleet: initialFleet,
  sensors: initialSensors,
  predictions: initialPredictions,
  maintenanceTasks: initialTasks,
  alerts: initialAlerts,
  notifications: [],
  auditLogs: [],
  reliabilityAnalytics: null,
  timeSeriesData: initialTimeSeries,
  metrics: initialMetrics,

  selectedAircraftId: initialFleet[0].id,
  selectedSubsystem: null,
  pendingWorkOrderDraft: null,

  searchQuery: '',
  selectedModelFilter: 'ALL',
  selectedRiskFilter: 'ALL',
  selectedAirlineFilter: 'ALL',

  isLiveSimulating: true,
  activeSessionId: null,

  isLoading: false,
  isBackendConnected: false,
  error: null,

  setSelectedAircraftId: (id: string) => {
    set({ selectedAircraftId: id, selectedSubsystem: null });
    get().fetchAircraftDetails(id);
  },
  setSelectedSubsystem: (sub: string | null) => set({ selectedSubsystem: sub }),
  setPendingWorkOrderDraft: (draft) => set({ pendingWorkOrderDraft: draft }),

  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setFilterModel: (model) => set({ selectedModelFilter: model }),
  setFilterRisk: (risk) => set({ selectedRiskFilter: risk }),
  setFilterAirline: (airline) => set({ selectedAirlineFilter: airline }),

  // ── Fetch all data from Node.js backend ──
  fetchFleetData: async () => {
    set({ isLoading: true, error: null });
    try {
      const [
        aircraftRes,
        overviewRes,
        predictionsRes,
        alertsRes,
        maintenanceRes,
        notificationsRes,
        auditRes,
        analyticsRes,
      ] = await Promise.all([
        aircraftApi.getAircraftList({ limit: 50 }).catch(() => null),
        dashboardApi.getOverview().catch(() => null),
        predictionApi.getPredictions({ limit: 50 }).catch(() => null),
        alertApi.getAlerts({ limit: 50 }).catch(() => null),
        maintenanceApi.getMaintenanceList({ limit: 100 }).catch(() => null),
        notificationApi.getNotifications(30).catch(() => null),
        auditApi.getAuditLogs(50).catch(() => null),
        analyticsApi.getReliability().catch(() => null),
      ]);

      if (aircraftRes && aircraftRes.success && aircraftRes.data) {
        const rawAircraft = Array.isArray(aircraftRes.data) ? aircraftRes.data : [];
        const rawPredictions = predictionsRes?.success && Array.isArray(predictionsRes.data) ? predictionsRes.data : [];
        const rawAlerts = alertsRes?.success && Array.isArray(alertsRes.data) ? alertsRes.data : [];
        const rawTasks = maintenanceRes?.success && Array.isArray(maintenanceRes.data) ? maintenanceRes.data : [];
        const rawNotifs = notificationsRes?.success && Array.isArray(notificationsRes.data) ? notificationsRes.data : [];
        const rawAudits = auditRes?.success && Array.isArray(auditRes.data) ? auditRes.data : [];

        const mappedFleet = rawAircraft.map((a) => mapBackendAircraftToFrontend(a, [], rawPredictions));
        const mappedPredictions = rawPredictions.map(mapBackendPredictionToFrontend);
        const mappedAlerts = rawAlerts.map(mapBackendAlertToFrontend);
        const mappedTasks = rawTasks.map(mapBackendMaintenanceToFrontend);

        const mappedMetrics = overviewRes?.success && overviewRes.data
          ? mapBackendOverviewToFrontend(overviewRes.data, mappedPredictions.length, mappedTasks.length, mappedAlerts.length)
          : getFleetMetricsSummary(mappedFleet, mappedPredictions, mappedTasks, mappedAlerts);

        const currentSelectedId = get().selectedAircraftId;
        const exists = mappedFleet.some((a) => a.id === currentSelectedId);
        const selectedId = exists ? currentSelectedId : mappedFleet[0]?.id || currentSelectedId;

        set({
          fleet: mappedFleet.length > 0 ? mappedFleet : get().fleet,
          predictions: mappedPredictions,
          alerts: mappedAlerts,
          maintenanceTasks: mappedTasks,
          notifications: rawNotifs,
          auditLogs: rawAudits,
          reliabilityAnalytics: analyticsRes?.success && analyticsRes.data ? analyticsRes.data : get().reliabilityAnalytics,
          metrics: mappedMetrics,
          selectedAircraftId: selectedId,
          isBackendConnected: true,
          isLoading: false,
        });

        // Hydrate selected aircraft telemetry details
        if (selectedId) {
          get().fetchAircraftDetails(selectedId);
        }
      } else {
        set({ isBackendConnected: false, isLoading: false });
      }
    } catch (err: any) {
      console.warn('Backend connection fallback to initial datasets:', err?.message);
      set({ isLoading: false, isBackendConnected: false, error: err?.message || 'Failed to connect to backend' });
    }
  },

  // ── Fetch specific aircraft details ──
  fetchAircraftDetails: async (id: string) => {
    try {
      const [aircraftRes, healthRes, compRes, telemRes, predRes, maintRes] = await Promise.all([
        aircraftApi.getAircraftById(id).catch(() => null),
        aircraftApi.getAircraftHealth(id).catch(() => null),
        aircraftApi.getAircraftComponents(id).catch(() => null),
        telemetryApi.getHistory(id, { limit: 60 }).catch(() => null),
        aircraftApi.getAircraftPredictions(id).catch(() => null),
        aircraftApi.getAircraftMaintenance(id).catch(() => null),
      ]);

      if (aircraftRes && aircraftRes.success && aircraftRes.data) {
        const rawComp = compRes?.success && Array.isArray(compRes.data) ? compRes.data : [];
        const rawPred = predRes?.success && Array.isArray(predRes.data) ? predRes.data : [];
        const rawTelem = telemRes?.success && Array.isArray(telemRes.data) ? telemRes.data : [];

        const updatedAircraft = mapBackendAircraftToFrontend(aircraftRes.data, rawComp, rawPred);
        if (healthRes?.success && healthRes.data) {
          updatedAircraft.healthScore = healthRes.data.score;
        }

        // Convert telemetry readings to time series
        if (rawTelem.length > 0) {
          const timeSeries = rawTelem.reverse().map(mapBackendSensorReadingToTimeSeries);
          set({ timeSeriesData: timeSeries });
        }

        set((state) => ({
          fleet: state.fleet.map((a) => (a.id === id ? updatedAircraft : a)),
        }));
      }
    } catch (err) {
      console.warn('Could not fetch aircraft details:', id);
    }
  },

  refreshDashboardOverview: async () => {
    try {
      if (!get().isBackendConnected) return;
      const res = await dashboardApi.getOverview().catch(() => null);
      if (res?.success && res.data) {
        const state = get();
        set({
          metrics: mapBackendOverviewToFrontend(
            res.data,
            state.predictions.length,
            state.maintenanceTasks.length,
            state.alerts.length
          ),
        });
      }
    } catch {}
  },

  refreshAnalyticsAndAudit: async () => {
    try {
      if (!get().isBackendConnected) return;
      const [analyticsRes, auditRes] = await Promise.all([
        analyticsApi.getReliability().catch(() => null),
        auditApi.getAuditLogs(50).catch(() => null),
      ]);
      set((state) => ({
        reliabilityAnalytics: analyticsRes?.success && analyticsRes.data ? analyticsRes.data : state.reliabilityAnalytics,
        auditLogs: auditRes?.success && Array.isArray(auditRes.data) ? auditRes.data : state.auditLogs,
      }));
    } catch {}
  },

  // ── Acknowledge Alert (never marks Resolved!) ──
  acknowledgeAlert: async (alertId: string) => {
    try {
      if (get().isBackendConnected) {
        const res = await alertApi.acknowledgeAlert(alertId);
        if (res?.success && res.data) {
          get().handleSyncAlert(res.data);
          return;
        }
      }
    } catch (err) {
      console.warn('Backend alert acknowledge failed, updating locally');
    }

    set((state) => {
      const updatedAlerts = state.alerts.map((a) =>
        a.id === alertId ? { ...a, acknowledged: true } : a
      );
      const newMetrics = getFleetMetricsSummary(state.fleet, state.predictions, state.maintenanceTasks, updatedAlerts);
      return { alerts: updatedAlerts, metrics: newMetrics };
    });
  },

  // ── Confirm Alert Resolution ──
  resolveAlert: async (alertId: string) => {
    try {
      if (get().isBackendConnected) {
        const res = await alertApi.resolveAlert(alertId);
        if (res?.success && res.data) {
          get().handleSyncAlert(res.data);
          get().refreshDashboardOverview();
          return;
        }
      }
    } catch (err) {
      console.warn('Backend alert resolve failed, updating locally');
    }

    set((state) => {
      const updatedAlerts = state.alerts.map((a) =>
        a.id === alertId
          ? { ...a, acknowledged: true, severity: 'Resolved' as const, maintenanceStatus: 'RESOLVED' as const }
          : a
      );
      const newMetrics = getFleetMetricsSummary(state.fleet, state.predictions, state.maintenanceTasks, updatedAlerts);
      return { alerts: updatedAlerts, metrics: newMetrics };
    });
  },

  // ── Add Maintenance Work Order (with exact subsystem category & cross-module sync) ──
  addMaintenanceTask: async (taskData) => {
    try {
      if (get().isBackendConnected) {
        const createdRes = await maintenanceApi.createMaintenance({
          aircraftId: taskData.aircraftId,
          componentId: taskData.componentId,
          subsystemCategory: taskData.component,
          predictionId: taskData.predictionId,
          alertId: taskData.alertId,
          maintenanceType: taskData.maintenanceType || (taskData.predictionId || taskData.alertId ? 'PREDICTIVE' : 'SCHEDULED'),
          description: taskData.taskDescription,
          recommendedAction: taskData.recommendedAction,
          technician: taskData.technician,
          priority: taskData.priority.toUpperCase(),
          status: mapFrontendStatusToBackend(taskData.status || 'Upcoming'),
          scheduledDate: taskData.dueDate,
          estimatedHours: taskData.estimatedDurationHours,
          estimatedCost: taskData.estimatedCost,
          hangarLocation: taskData.hangarLocation,
          notes: taskData.notes,
        });

        if (createdRes.success && createdRes.data) {
          const newTask = mapBackendMaintenanceToFrontend(createdRes.data);
          get().handleSyncWorkOrder(createdRes.data);
          get().refreshDashboardOverview();
          get().refreshAnalyticsAndAudit();
          return newTask;
        }
      }
    } catch (err) {
      console.warn('Backend maintenance task creation failed, creating locally', err);
    }

    let createdLocal: MaintenanceTask | null = null;
    set((state) => {
      const newTask: MaintenanceTask = {
        ...taskData,
        id: `MT-${Date.now()}`,
        taskCode: `WO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        createdAt: new Date().toISOString().split('T')[0],
      };
      createdLocal = newTask;
      const updatedTasks = upsertById(state.maintenanceTasks, newTask, true);
      const updatedFleet = state.fleet.map((a) =>
        a.id === newTask.aircraftId && a.aircraftStatus === 'ACTIVE'
          ? { ...a, aircraftStatus: 'MAINTENANCE' as const }
          : a
      );
      const updatedPredictions = state.predictions.map((p) => {
        const matchById = newTask.predictionId && p.id === newTask.predictionId;
        const matchBySub =
          !newTask.predictionId &&
          p.aircraftId === newTask.aircraftId &&
          p.maintenanceStatus === 'NO_ACTION' &&
          subsystemsMatch(p.component, newTask.component);
        if (matchById || matchBySub) {
          return {
            ...p,
            maintenanceStatus: 'WORK_ORDER_CREATED' as const,
            workOrderId: newTask.id,
            workOrderCode: newTask.taskCode,
            workOrderStatus: 'PENDING',
          };
        }
        return p;
      });
      const updatedAlerts = state.alerts.map((al) => {
        const matchById = newTask.alertId && al.id === newTask.alertId;
        const matchBySub =
          !newTask.alertId &&
          al.aircraftId === newTask.aircraftId &&
          al.severity !== 'Resolved' &&
          subsystemsMatch(al.component, newTask.component);
        if (matchById || matchBySub) {
          return {
            ...al,
            acknowledged: true,
            maintenanceStatus: 'WORK_ORDER_CREATED' as const,
            workOrderId: newTask.id,
            workOrderCode: newTask.taskCode,
            workOrderStatus: 'PENDING',
          };
        }
        return al;
      });
      const newMetrics = getFleetMetricsSummary(updatedFleet, updatedPredictions, updatedTasks, updatedAlerts);
      return {
        maintenanceTasks: updatedTasks,
        fleet: updatedFleet,
        predictions: updatedPredictions,
        alerts: updatedAlerts,
        metrics: newMetrics,
      };
    });
    return createdLocal;
  },

  updateMaintenanceTask: async (id, updates) => {
    try {
      if (get().isBackendConnected) {
        const res = await maintenanceApi.updateMaintenance(id, {
          ...(updates.component ? { subsystemCategory: updates.component } : {}),
          ...(updates.componentId !== undefined ? { componentId: updates.componentId } : {}),
          ...(updates.taskDescription !== undefined ? { description: updates.taskDescription } : {}),
          ...(updates.recommendedAction !== undefined ? { recommendedAction: updates.recommendedAction } : {}),
          ...(updates.technician !== undefined ? { technician: updates.technician } : {}),
          ...(updates.priority !== undefined ? { priority: updates.priority.toUpperCase() as any } : {}),
          ...(updates.status !== undefined ? { status: mapFrontendStatusToBackend(updates.status) as any } : {}),
          ...(updates.dueDate !== undefined ? { scheduledDate: updates.dueDate } : {}),
          ...(updates.estimatedCost !== undefined ? { estimatedCost: updates.estimatedCost } : {}),
          ...(updates.estimatedDurationHours !== undefined ? { estimatedHours: updates.estimatedDurationHours } : {}),
          ...(updates.hangarLocation !== undefined ? { hangarLocation: updates.hangarLocation } : {}),
          ...(updates.notes !== undefined ? { notes: updates.notes } : {}),
          ...(updates.resolveAlert !== undefined ? { resolveAlert: updates.resolveAlert } : {}),
          ...(updates.predictionMaintenanceStatus !== undefined
            ? { predictionMaintenanceStatus: updates.predictionMaintenanceStatus }
            : {}),
        });
        if (res.success && res.data) {
          const mapped = mapBackendMaintenanceToFrontend(res.data);
          get().handleSyncWorkOrder(res.data);
          get().refreshDashboardOverview();
          get().refreshAnalyticsAndAudit();
          return mapped;
        }
      }
    } catch (err) {
      console.warn('Backend maintenance update failed, updating locally', err);
    }

    let updatedLocal: MaintenanceTask | null = null;
    set((state) => {
      const updatedTasks = state.maintenanceTasks.map((t) => {
        if (t.id !== id && t.taskCode !== id) return t;
        const nextStatus: MaintenanceTask['status'] =
          updates.status === 'IN_PROGRESS' || updates.status === 'In Progress'
            ? 'In Progress'
            : updates.status === 'COMPLETED' || updates.status === 'Completed' || updates.status === 'CLOSED'
            ? 'Completed'
            : updates.status === 'DEFERRED' || updates.status === 'Deferred'
            ? 'Deferred'
            : updates.status
            ? 'Upcoming'
            : t.status;
        updatedLocal = {
          ...t,
          ...(updates.component ? { component: updates.component } : {}),
          ...(updates.taskDescription ? { taskDescription: updates.taskDescription } : {}),
          ...(updates.technician ? { technician: updates.technician } : {}),
          ...(updates.priority ? { priority: updates.priority } : {}),
          ...(updates.dueDate ? { dueDate: updates.dueDate } : {}),
          ...(updates.estimatedCost !== undefined ? { estimatedCost: updates.estimatedCost } : {}),
          ...(updates.estimatedDurationHours !== undefined ? { estimatedDurationHours: updates.estimatedDurationHours } : {}),
          ...(updates.hangarLocation ? { hangarLocation: updates.hangarLocation } : {}),
          ...(updates.notes !== undefined ? { notes: updates.notes } : {}),
          status: nextStatus,
          completedDate: nextStatus === 'Completed' && !t.completedDate ? new Date().toISOString().split('T')[0] : t.completedDate,
        };
        return updatedLocal;
      });
      const newMetrics = getFleetMetricsSummary(state.fleet, state.predictions, updatedTasks, state.alerts);
      return { maintenanceTasks: updatedTasks, metrics: newMetrics };
    });
    return updatedLocal;
  },

  updateMaintenanceStatus: async (id, status, options) => {
    return get().updateMaintenanceTask(id, {
      status,
      resolveAlert: options?.resolveAlert,
      notes: options?.notes,
      predictionMaintenanceStatus: options?.predictionMaintenanceStatus,
    });
  },

  runAircraftPrediction: async (aircraftId: string) => {
    try {
      if (!get().isBackendConnected) return;
      const res = await predictionApi.runManualPrediction(aircraftId);
      if (res.success && res.data?.savedPrediction) {
        get().handleSyncPrediction(res.data.savedPrediction);
        get().refreshDashboardOverview();
      } else {
        const listRes = await predictionApi.getPredictions({ limit: 50 }).catch(() => null);
        if (listRes?.success && Array.isArray(listRes.data)) {
          set({ predictions: listRes.data.map(mapBackendPredictionToFrontend) });
        }
      }
    } catch (err) {
      console.warn('Manual prediction trigger failed:', err);
    }
  },

  updatePredictionMaintenanceStatus: async (predictionId: string, maintenanceStatus: string) => {
    try {
      if (get().isBackendConnected) {
        const res = await predictionApi.updateMaintenanceStatus(predictionId, maintenanceStatus);
        if (res.success && res.data) {
          get().handleSyncPrediction(res.data);
          return;
        }
      }
    } catch (err) {
      console.warn('Prediction workflow update failed:', err);
    }
    set((state) => ({
      predictions: state.predictions.map((p) =>
        p.id === predictionId ? { ...p, maintenanceStatus: maintenanceStatus as any } : p
      ),
    }));
  },

  markNotificationRead: async (id: string) => {
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
    try {
      if (get().isBackendConnected) await notificationApi.markRead(id);
    } catch {}
  },

  markAllNotificationsRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    try {
      if (get().isBackendConnected) await notificationApi.markAllRead();
    } catch {}
  },

  toggleLiveSimulation: () => set((state) => ({ isLiveSimulating: !state.isLiveSimulating })),

  // ── Simulation Controls ──
  startSimulation: async (aircraftId: string, scenario: string, speed: number = 1) => {
    try {
      const res = await simulationApi.start(aircraftId, scenario as any, speed);
      if (res.success && res.data) {
        set({ activeSessionId: res.data.sessionId, isLiveSimulating: true });
      }
    } catch (err: any) {
      console.error('Failed to start simulation:', err?.message);
    }
  },

  stopSimulation: async (sessionId?: string) => {
    try {
      const sid = sessionId || get().activeSessionId;
      if (sid) {
        await simulationApi.stop(sid);
      }
      set({ activeSessionId: null, isLiveSimulating: false });
    } catch (err: any) {
      console.error('Failed to stop simulation:', err?.message);
    }
  },

  // ── Handle incoming Socket.IO live telemetry tick ──
  handleSocketTelemetry: (payload: TelemetryUpdatePayload) => {
    if (!get().isLiveSimulating) return;

    set((state) => {
      const dateObj = new Date(payload.timestamp);
      const timeLabel = isNaN(dateObj.getTime())
        ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      const newPoint: TimeSeriesSensorPoint = {
        timestamp: payload.timestamp,
        timeLabel,
        engineTemp: payload.engineTemperature,
        oilPressure: payload.oilPressure,
        vibration: payload.engineVibration,
        fuelConsumption: payload.fuelFlow,
        batteryVoltage: payload.batteryVoltage,
        hydraulicPressure: payload.hydraulicPressure,
      };

      // Limit time series array to max 60 data points for UI performance
      const updatedTimeSeries = [...state.timeSeriesData.slice(-59), newPoint];

      // Update matching aircraft health score & status if payload matches
      let updatedFleet = state.fleet;
      if (payload.aircraftId && payload.health) {
        const targetId = payload.aircraftId;
        const newScore = payload.health.score;
        const newRisk: RiskLevel = payload.health.status === 'CRITICAL' ? 'Critical' : payload.health.status === 'WARNING' ? 'Warning' : 'Healthy';

        updatedFleet = state.fleet.map((ac) => {
          if (ac.id === targetId || ac.tailNumber === targetId || ac.id.toLowerCase() === targetId.toLowerCase()) {
            // Compute real-time subsystem impacts from live telemetry
            let engineScore = 100;
            if (payload.engineTemperature > 90) engineScore -= (payload.engineTemperature - 90) * 3;
            if (payload.engineVibration > 0.3) engineScore -= (payload.engineVibration - 0.3) * 100;
            if (payload.oilPressure < 40) engineScore -= (40 - payload.oilPressure) * 2.5;
            engineScore = Math.max(18, Math.min(100, Math.round(engineScore)));

            let hydScore = 100;
            if (payload.hydraulicPressure < 2900) hydScore -= ((2900 - payload.hydraulicPressure) / 1000) * 85;
            hydScore = Math.max(20, Math.min(100, Math.round(hydScore)));

            let batScore = 100;
            if (payload.batteryVoltage < 27.5) batScore -= (27.5 - payload.batteryVoltage) * 25;
            batScore = Math.max(22, Math.min(100, Math.round(batScore)));

            let fuelScore = payload.scenario === 'FUEL_SYSTEM_DEGRADATION' ? Math.max(30, Math.min(95, newScore + 4)) : 95;

            const updatedSubsystems = (ac.subsystems || []).map((sub) => {
              let score = sub.healthPercentage;
              if (sub.name === 'Engine') score = engineScore;
              else if (sub.name === 'Hydraulic') score = hydScore;
              else if (sub.name === 'Battery') score = batScore;
              else if (sub.name === 'Electrical System') score = Math.round((batScore + 95) / 2);
              else if (sub.name === 'Fuel System') score = fuelScore;

              const risk: RiskLevel = score >= 80 ? 'Healthy' : score >= 50 ? 'Warning' : 'Critical';
              const status: 'Normal' | 'Degraded' | 'Critical Failure Risk' =
                risk === 'Healthy' ? 'Normal' : risk === 'Warning' ? 'Degraded' : 'Critical Failure Risk';

              return {
                ...sub,
                healthPercentage: score,
                riskLevel: risk,
                status,
                trendIndicator: score < 60 ? ('down' as const) : score < 80 ? ('stable' as const) : ('up' as const),
              };
            });

            return {
              ...ac,
              healthScore: newScore,
              riskLevel: newRisk,
              subsystems: updatedSubsystems,
              predictedFailureRisk: payload.prediction ? payload.prediction.riskScore : ac.predictedFailureRisk,
              remainingFlightHours: payload.prediction ? payload.prediction.estimatedRemainingHours : ac.remainingFlightHours,
            };
          }
          return ac;
        });
      }

      // Live update corresponding sensor records in store (throttled to avoid re-filtering 5,000 rows on every tick)
      let updatedSensors = state.sensors;
      let sensorsChanged = false;
      const nowMs = Date.now();
      if (payload.aircraftId && nowMs - lastSensorSyncTimestamp >= SENSOR_SYNC_INTERVAL_MS) {
        lastSensorSyncTimestamp = nowMs;
        const targetId = payload.aircraftId.toLowerCase();
        const targetAircraft = updatedFleet.find(
          (a) => a.id.toLowerCase() === targetId || a.tailNumber.toLowerCase() === targetId
        );
        const targetTail = targetAircraft?.tailNumber.toLowerCase();

        updatedSensors = state.sensors.map((s) => {
          const matchesAircraft =
            s.aircraftId.toLowerCase() === targetId ||
            s.tailNumber.toLowerCase() === targetId ||
            (targetTail ? s.tailNumber.toLowerCase() === targetTail : false);

          if (!matchesAircraft) return s;

          const nameLower = s.name.toLowerCase();
          if (s.category === 'Engine' && nameLower.includes('egt')) {
            sensorsChanged = true;
            const val = payload.exhaustGasTemp || payload.engineTemperature;
            return {
              ...s,
              currentValue: val,
              status: val > 720 ? ('Critical' as const) : val > 690 ? ('Warning' as const) : ('Healthy' as const),
            };
          }
          if (s.category === 'Engine' && nameLower.includes('oil pressure')) {
            sensorsChanged = true;
            const val = payload.oilPressure;
            return {
              ...s,
              currentValue: val,
              status: val < 32 ? ('Critical' as const) : val < 40 ? ('Warning' as const) : ('Healthy' as const),
            };
          }
          if (s.category === 'Engine' && nameLower.includes('vibration')) {
            sensorsChanged = true;
            const val = payload.engineVibration;
            return {
              ...s,
              currentValue: val,
              status: val > 0.7 ? ('Critical' as const) : val > 0.45 ? ('Warning' as const) : ('Healthy' as const),
            };
          }
          if (s.category === 'Hydraulic' && nameLower.includes('pressure')) {
            sensorsChanged = true;
            const val = payload.hydraulicPressure;
            return {
              ...s,
              currentValue: val,
              status: val < 2500 ? ('Critical' as const) : val < 2850 ? ('Warning' as const) : ('Healthy' as const),
            };
          }
          if (s.category === 'Hydraulic' && nameLower.includes('temp')) {
            sensorsChanged = true;
            const val = payload.hydraulicTemperature;
            return {
              ...s,
              currentValue: val,
              status: val > 95 ? ('Critical' as const) : val > 85 ? ('Warning' as const) : ('Healthy' as const),
            };
          }
          if (s.category === 'Electrical System' && nameLower.includes('voltage')) {
            sensorsChanged = true;
            const val = payload.batteryVoltage;
            return {
              ...s,
              currentValue: val,
              status: val < 25.5 ? ('Critical' as const) : val < 27.2 ? ('Warning' as const) : ('Healthy' as const),
            };
          }
          return s;
        });
      }

      // Append new prediction if provided in tick
      let updatedPredictions = state.predictions;
      if (payload.prediction) {
        const pred = payload.prediction;
        const targetAircraft = updatedFleet.find((a) => a.id === payload.aircraftId || a.tailNumber === payload.aircraftId);
        const newPred: AiPrediction = {
          id: `pred-live-${Date.now()}`,
          aircraftId: payload.aircraftId,
          tailNumber: targetAircraft?.tailNumber || payload.aircraftId,
          model: targetAircraft?.model || 'A350-900',
          airline: 'Ethiopian Airlines',
          component: 'Engine',
          failureProbability: pred.riskScore,
          remainingUsefulLife: pred.estimatedRemainingHours,
          confidenceScore: 94,
          predictedFailureDate: new Date(Date.now() + pred.estimatedRemainingHours * 3600 * 1000).toISOString().split('T')[0],
          recommendedAction: pred.recommendedAction,
          riskLevel: pred.riskLevel === 'CRITICAL' ? 'Critical' : pred.riskLevel === 'HIGH' || pred.riskLevel === 'MEDIUM' ? 'Warning' : 'Healthy',
          explainableFeatures: [
            { name: 'Engine Vibration', weightPercentage: 42, description: `Vibration at ${payload.engineVibration} g`, impactValue: `+${payload.engineVibration} g`, direction: 'increases_risk' },
            { name: 'Oil Pressure', weightPercentage: 35, description: `Pressure at ${payload.oilPressure} PSI`, impactValue: `${payload.oilPressure} PSI`, direction: 'increases_risk' },
            { name: 'Engine Temperature', weightPercentage: 23, description: `Temperature at ${payload.engineTemperature}°C`, impactValue: `${payload.engineTemperature}°C`, direction: 'increases_risk' },
          ],
          anomalyScore: pred.riskScore / 100,
          predictionDate: new Date().toISOString().split('T')[0],
        };
        updatedPredictions = [newPred, ...state.predictions.slice(0, 49)];
      }

      const newMetrics =
        updatedFleet !== state.fleet || updatedPredictions !== state.predictions
          ? getFleetMetricsSummary(updatedFleet, updatedPredictions, state.maintenanceTasks, state.alerts)
          : state.metrics;

      return {
        timeSeriesData: updatedTimeSeries,
        fleet: updatedFleet,
        predictions: updatedPredictions,
        metrics: newMetrics,
        ...(sensorsChanged ? { sensors: updatedSensors } : {}),
      };
    });
  },

  // ── Real-Time Cross-Module Synchronization Handlers ──
  handleSyncWorkOrder: (record: any) => {
    if (!record || !record.id) return;
    const mappedTask = mapBackendMaintenanceToFrontend(record);
    set((state) => {
      const updatedTasks = upsertById(state.maintenanceTasks, mappedTask, true);

      // Keep prediction linkage in sync even if only the workOrder event arrived
      let updatedPredictions = state.predictions;
      if (mappedTask.predictionId) {
        const wfStatus =
          mappedTask.status === 'In Progress'
            ? ('MAINTENANCE_IN_PROGRESS' as const)
            : mappedTask.status === 'Completed'
            ? ('INSPECTION_COMPLETED' as const)
            : ('WORK_ORDER_CREATED' as const);
        updatedPredictions = state.predictions.map((p) =>
          p.id === mappedTask.predictionId
            ? {
                ...p,
                maintenanceStatus: p.maintenanceStatus === 'RESOLVED' || p.maintenanceStatus === 'CLOSED' ? p.maintenanceStatus : wfStatus,
                workOrderId: mappedTask.id,
                workOrderCode: mappedTask.taskCode,
                workOrderStatus: mappedTask.rawStatus || mappedTask.status,
              }
            : p
        );
      }

      // Keep alert linkage in sync without resolving it falsely
      let updatedAlerts = state.alerts;
      if (mappedTask.alertId) {
        const wfStatus =
          mappedTask.status === 'In Progress'
            ? ('MAINTENANCE_IN_PROGRESS' as const)
            : mappedTask.status === 'Completed'
            ? ('INSPECTION_COMPLETED' as const)
            : ('WORK_ORDER_CREATED' as const);
        updatedAlerts = state.alerts.map((al) =>
          al.id === mappedTask.alertId
            ? {
                ...al,
                acknowledged: true,
                maintenanceStatus: al.maintenanceStatus === 'RESOLVED' ? al.maintenanceStatus : wfStatus,
                workOrderId: mappedTask.id,
                workOrderCode: mappedTask.taskCode,
                workOrderStatus: mappedTask.rawStatus || mappedTask.status,
              }
            : al
        );
      }

      const newMetrics = getFleetMetricsSummary(state.fleet, updatedPredictions, updatedTasks, updatedAlerts);
      return {
        maintenanceTasks: updatedTasks,
        predictions: updatedPredictions,
        alerts: updatedAlerts,
        metrics: newMetrics,
      };
    });
  },

  handleSyncPrediction: (pred: any) => {
    if (!pred || !pred.id) return;
    const mapped = mapBackendPredictionToFrontend(pred);
    set((state) => {
      const updatedPredictions = upsertById(state.predictions, mapped, true);
      return { predictions: updatedPredictions };
    });
  },

  handleSyncAlert: (alert: any) => {
    if (!alert || !alert.id) return;
    const mapped = mapBackendAlertToFrontend(alert);
    set((state) => {
      const updatedAlerts = upsertById(state.alerts, mapped, true);
      const newMetrics = getFleetMetricsSummary(state.fleet, state.predictions, state.maintenanceTasks, updatedAlerts);
      return { alerts: updatedAlerts, metrics: newMetrics };
    });
  },

  handleSyncAircraft: (ac: any) => {
    if (!ac || !ac.id) return;
    set((state) => {
      const updatedFleet = state.fleet.map((a) =>
        a.id === ac.id
          ? {
              ...a,
              aircraftStatus: ac.status || a.aircraftStatus,
              healthScore: typeof ac.healthScore === 'number' ? ac.healthScore : a.healthScore,
            }
          : a
      );
      const newMetrics = getFleetMetricsSummary(updatedFleet, state.predictions, state.maintenanceTasks, state.alerts);
      return { fleet: updatedFleet, metrics: newMetrics };
    });
  },

  handleSyncNotification: (notif: any) => {
    if (!notif || !notif.id) return;
    set((state) => ({
      notifications: upsertById(state.notifications, notif, true).slice(0, 40),
    }));
  },
}));
