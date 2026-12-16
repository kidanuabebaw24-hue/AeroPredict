import React, { useState } from 'react';
import { useFleetStore } from '../store/useFleetStore';
import { FleetAlert } from '../types/fleet';
import { Badge } from '../components/ui/Badge';
import { 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2, 
  Clock, 
  Plane, 
  Wrench, 
  ShieldAlert,
  Search,
  Filter
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const AlertsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    alerts,
    maintenanceTasks,
    acknowledgeAlert,
    resolveAlert,
    setSelectedAircraftId,
    setPendingWorkOrderDraft,
  } = useFleetStore();

  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredAlerts = alerts.filter((a) => {
    const matchesSev = severityFilter === 'ALL' || a.severity === severityFilter;
    const matchesSearch =
      searchTerm === '' ||
      a.tailNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.component.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.title.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSev && matchesSearch;
  });

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-red-500 shrink-0" />
            <span>Flight Operations Telemetry Alert Timeline</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            Real-time critical, warning, and informational flight anomaly logs requiring technical review.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-mono bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 self-start sm:self-auto shrink-0">
          <span className="text-slate-500 dark:text-slate-400 font-bold">UNACKNOWLEDGED ALERTS:</span>
          <span className="text-red-600 dark:text-red-400 font-bold">{alerts.filter(a => !a.acknowledged).length}</span>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="glass-panel rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0 w-full">
          <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Search alert title, tail #, component..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 font-medium"
            />
          </div>

          <select
            aria-label="Filter alerts by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="w-full sm:w-auto min-w-0 px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-medium cursor-pointer"
          >
            <option value="ALL">All Severities</option>
            <option value="Critical">Critical Only</option>
            <option value="Warning">Warning Only</option>
            <option value="Info">Info Only</option>
            <option value="Resolved">Resolved Only</option>
          </select>
        </div>
      </div>

      {/* Timeline Layout */}
      <div className="relative pl-5 sm:pl-6 space-y-5 sm:space-y-6 before:absolute before:left-2 before:sm:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
        {filteredAlerts.map((alert) => {
          const isCritical = alert.severity === 'Critical';
          const isWarning = alert.severity === 'Warning';
          const linkedWo =
            maintenanceTasks.find((t) => (alert.workOrderId && t.id === alert.workOrderId) || t.alertId === alert.id);
          const woCode = alert.workOrderCode || linkedWo?.taskCode;
          const woStatus = alert.workOrderStatus || linkedWo?.status;

          return (
            <div key={alert.id} className="relative group">
              {/* Dot icon on line */}
              <div
                className={`absolute -left-5 sm:-left-6 top-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 flex items-center justify-center bg-white dark:bg-slate-950 ${
                  isCritical
                    ? 'border-red-500 text-red-500'
                    : isWarning
                    ? 'border-amber-500 text-amber-500'
                    : 'border-emerald-500 text-emerald-500'
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    isCritical ? 'bg-red-500 animate-ping' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
              </div>

              {/* Alert Card Content */}
              <div className="glass-panel glass-panel-hover rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 min-w-0">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 sm:gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge level={alert.severity} size="sm" />
                      <span className="text-sm font-bold text-slate-900 dark:text-white break-words">{alert.title}</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono">
                      <span>Tail: <strong className="text-slate-900 dark:text-white">{alert.tailNumber}</strong></span>
                      <span>• Component: <strong className="text-blue-600 dark:text-blue-400">{alert.component}</strong></span>
                      <span>• Time: {alert.timestamp} ({alert.date})</span>
                      {woCode && (
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/20 font-bold text-[10px]">
                          Work Order: {woCode} ({woStatus || alert.maintenanceStatus || 'OPEN'})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!alert.acknowledged ? (
                      <button
                        type="button"
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="px-3 py-2 sm:py-1.5 bg-emerald-500/10 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-300 hover:text-white rounded-xl text-xs font-semibold border border-emerald-500/30 transition-all flex items-center space-x-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Acknowledge</span>
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500 font-mono flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Acknowledged</span>
                      </span>
                    )}

                    {alert.severity !== 'Resolved' && woStatus === 'Completed' && (
                      <button
                        type="button"
                        onClick={() => resolveAlert(alert.id)}
                        className="px-3 py-2 sm:py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-all shadow"
                      >
                        Confirm Resolved
                      </button>
                    )}

                    {woCode ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAircraftId(alert.aircraftId);
                          navigate('/maintenance');
                        }}
                        className="px-3 py-2 sm:py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-xl text-xs font-semibold transition-all border border-slate-300 dark:border-slate-700"
                      >
                        View {woCode} →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAircraftId(alert.aircraftId);
                          setPendingWorkOrderDraft({
                            aircraftId: alert.aircraftId,
                            component: alert.component,
                            componentId: alert.componentId,
                            alertId: alert.id,
                            description: `${alert.title}: ${alert.description}`,
                            recommendedAction: alert.recommendedAction,
                            priority:
                              alert.severity === 'Critical'
                                ? 'Critical'
                                : alert.severity === 'Warning'
                                ? 'High'
                                : 'Medium',
                            maintenanceType: 'CORRECTIVE',
                          });
                          navigate('/maintenance');
                        }}
                        className="px-3 py-2 sm:py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-all shadow"
                      >
                        Schedule Maintenance →
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1 font-medium break-words">
                  {alert.description}
                </p>

                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800/80 text-xs text-slate-800 dark:text-slate-300 font-mono flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <span className="text-amber-600 dark:text-amber-400 font-bold uppercase text-[10px] shrink-0">RECOMMENDED PROTOCOL:</span>
                  <span className="break-words">{alert.recommendedAction}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
