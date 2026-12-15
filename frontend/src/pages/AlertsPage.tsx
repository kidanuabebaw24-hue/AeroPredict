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
  const { alerts, acknowledgeAlert, setSelectedAircraftId } = useFleetStore();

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
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <ShieldAlert className="w-6 h-6 text-red-500" />
            <span>Flight Operations Telemetry Alert Timeline</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            Real-time critical, warning, and informational flight anomaly logs requiring technical review.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-mono bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400 font-bold">UNACKNOWLEDGED ALERTS:</span>
          <span className="text-red-600 dark:text-red-400 font-bold">{alerts.filter(a => !a.acknowledged).length}</span>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="glass-panel rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Search alert title, tail #, component..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 font-medium"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-medium cursor-pointer"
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
      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
        {filteredAlerts.map((alert) => {
          const isCritical = alert.severity === 'Critical';
          const isWarning = alert.severity === 'Warning';

          return (
            <div key={alert.id} className="relative group">
              {/* Dot icon on line */}
              <div
                className={`absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-white dark:bg-slate-950 ${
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
              <div className="glass-panel glass-panel-hover rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-3">
                      <Badge level={alert.severity} size="sm" />
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{alert.title}</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center space-x-3 font-mono">
                      <span>Tail: <strong className="text-slate-900 dark:text-white">{alert.tailNumber}</strong></span>
                      <span>• Component: <strong className="text-blue-600 dark:text-blue-400">{alert.component}</strong></span>
                      <span>• Time: {alert.timestamp} ({alert.date})</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    {!alert.acknowledged ? (
                      <button
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-300 hover:text-white rounded-xl text-xs font-semibold border border-emerald-500/30 transition-all flex items-center space-x-1"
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

                    <button
                      onClick={() => {
                        setSelectedAircraftId(alert.aircraftId);
                        navigate('/maintenance');
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-all shadow"
                    >
                      Schedule Maintenance →
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1 font-medium">
                  {alert.description}
                </p>

                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800/80 text-xs text-slate-800 dark:text-slate-300 font-mono flex items-center space-x-2">
                  <span className="text-amber-600 dark:text-amber-400 font-bold uppercase text-[10px]">RECOMMENDED PROTOCOL:</span>
                  <span>{alert.recommendedAction}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
