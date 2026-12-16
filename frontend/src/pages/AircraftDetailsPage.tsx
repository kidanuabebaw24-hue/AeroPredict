import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useFleetStore } from '../store/useFleetStore';
import { Badge } from '../components/ui/Badge';
import { AircraftSvg } from '../components/digital-twin/AircraftSvg';
import { LiveSensorChart } from '../components/charts/LiveSensorChart';
import { ExplainableAiPanel } from '../components/xai/ExplainableAiPanel';
import { MaintenanceTask } from '../types/fleet';
import { 
  Plane, 
  Wrench, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Layers,
} from 'lucide-react';

export const AircraftDetailsPage: React.FC = () => {
  const navigate = useNavigate();
  const { 
    fleet, 
    selectedAircraftId, 
    setSelectedAircraftId, 
    selectedSubsystem, 
    setSelectedSubsystem,
    predictions,
    maintenanceTasks,
    updateMaintenanceStatus,
    setPendingWorkOrderDraft,
    timeSeriesData
  } = useFleetStore();

  const aircraft = fleet.find((a) => a.id === selectedAircraftId) || fleet[0];
  const aircraftPredictions = predictions.filter((p) => p.aircraftId === aircraft.id);
  const primaryPrediction = aircraftPredictions[0];
  const aircraftWorkOrders = maintenanceTasks.filter((t) => t.aircraftId === aircraft.id);
  const openWorkOrders = aircraftWorkOrders.filter((t) => t.status !== 'Completed');

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Aircraft Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-600 dark:text-blue-400 shrink-0">
            <Plane className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono uppercase font-bold">SELECT AIRCRAFT FROM FLEET</div>
            <select
              aria-label="Select aircraft from fleet"
              value={aircraft.id}
              onChange={(e) => setSelectedAircraftId(e.target.value)}
              className="w-full sm:w-auto max-w-full min-w-0 mt-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs sm:text-sm px-3 py-1.5 rounded-xl focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {fleet.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.tailNumber} ({a.model} — {a.airline}) [{a.riskLevel}]
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-mono shrink-0">
          {aircraft.aircraftStatus && (
            <span className={`px-2.5 py-1 rounded-lg font-bold border ${
              aircraft.aircraftStatus === 'GROUNDED'
                ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30'
                : aircraft.aircraftStatus === 'MAINTENANCE'
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
            }`}>
              AIRCRAFT: {aircraft.aircraftStatus}
            </span>
          )}
          <span className="text-slate-500 dark:text-slate-400 font-bold">HEALTH:</span>
          <Badge level={aircraft.riskLevel} size="md" />
        </div>
      </div>

      {/* Hero Card */}
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 border border-slate-200 dark:border-slate-800 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-center">
          {/* Left Specs */}
          <div className="lg:col-span-2 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="px-3 py-1 bg-blue-600 text-white text-xs font-bold font-mono rounded-lg shadow">
                {aircraft.tailNumber}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-semibold break-all">ID: {aircraft.id}</span>
              <span className="text-xs text-slate-700 dark:text-slate-300 font-semibold">• {aircraft.airline}</span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {aircraft.model} Technical Profile
            </h1>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-xs font-mono pt-2">
              <div className="bg-slate-100/80 dark:bg-slate-900/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
                <span className="text-slate-500 uppercase text-[9px] block font-bold">Flight Hours</span>
                <span className="text-slate-900 dark:text-white text-sm sm:text-base font-bold">{aircraft.totalFlightHours.toLocaleString()} h</span>
              </div>
              <div className="bg-slate-100/80 dark:bg-slate-900/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
                <span className="text-slate-500 uppercase text-[9px] block font-bold">Flight Cycles</span>
                <span className="text-slate-900 dark:text-white text-sm sm:text-base font-bold">{aircraft.totalCycles.toLocaleString()}</span>
              </div>
              <div className="bg-slate-100/80 dark:bg-slate-900/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
                <span className="text-slate-500 uppercase text-[9px] block font-bold">Remaining RUL</span>
                <span className="text-amber-600 dark:text-amber-400 text-sm sm:text-base font-bold">{aircraft.remainingFlightHours} hrs</span>
              </div>
              <div className="bg-slate-100/80 dark:bg-slate-900/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
                <span className="text-slate-500 uppercase text-[9px] block font-bold">Last Inspection</span>
                <span className="text-blue-600 dark:text-blue-400 text-sm sm:text-base font-bold">{aircraft.lastMaintenance}</span>
              </div>
            </div>
          </div>

          {/* Right Health Score Gauge */}
          <div className="bg-slate-50 dark:bg-slate-900/90 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1 font-bold">
              COMPOSITE HEALTH SCORE
            </span>
            <div className="text-4xl sm:text-5xl font-black font-mono-telemetry my-1" style={{
              color: aircraft.healthScore < 60 ? '#EF4444' : aircraft.healthScore < 80 ? '#F59E0B' : '#10B981'
            }}>
              {aircraft.healthScore}%
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              Next Service Due: <strong className="text-slate-900 dark:text-white font-mono">{aircraft.nextScheduledMaintenance}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Digital Twin Visualization */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <Layers className="w-5 h-5 text-blue-500 shrink-0" />
            <span>Interactive Aircraft Digital Twin & Subsystems</span>
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            Tap or click any component hotspot below to isolate subsystem telemetry
          </span>
        </div>

        <AircraftSvg
          subsystems={aircraft.subsystems}
          selectedSubsystem={selectedSubsystem}
          onSelectSubsystem={(name) => setSelectedSubsystem(name)}
          aircraftModel={aircraft.model}
          tailNumber={aircraft.tailNumber}
        />
      </div>

      {/* Subsystem Health Cards Grid */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          Subsystem Diagnostics & Telemetry Gauges
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {aircraft.subsystems.map((sub) => {
            const isSelected = selectedSubsystem === sub.name;
            const TrendIcon = sub.trendIndicator === 'up' ? TrendingUp : sub.trendIndicator === 'down' ? TrendingDown : Minus;

            return (
              <div
                key={sub.id}
                onClick={() => setSelectedSubsystem(isSelected ? null : sub.name)}
                className={`glass-panel rounded-2xl p-5 border transition-all duration-200 cursor-pointer space-y-3 ${
                  isSelected
                    ? 'border-blue-500 ring-2 ring-blue-500/50 bg-blue-50/50 dark:bg-slate-800/90 shadow-xl'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/60 dark:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    {sub.name}
                  </span>
                  <Badge level={sub.riskLevel} size="sm" showIcon={false} />
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-black font-mono-telemetry text-slate-900 dark:text-white">
                    {sub.healthPercentage}%
                  </span>
                  <div className="flex items-center space-x-1 text-xs font-mono text-slate-500 dark:text-slate-400 font-bold">
                    <TrendIcon className={`w-3.5 h-3.5 ${sub.trendIndicator === 'down' ? 'text-red-500' : 'text-emerald-500'}`} />
                    <span>{sub.trendIndicator}</span>
                  </div>
                </div>

                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      sub.healthPercentage < 60
                        ? 'bg-red-500'
                        : sub.healthPercentage < 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${sub.healthPercentage}%` }}
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  <span>Sensors: <strong className="text-slate-900 dark:text-white">{sub.sensorCount}</strong></span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{sub.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Charts Stream */}
      <LiveSensorChart data={timeSeriesData} aircraftId={aircraft.id} />

      {/* Aircraft MRO Work Orders & Maintenance History */}
      <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <Wrench className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Aircraft MRO Work Orders & Maintenance History</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              {openWorkOrders.length} open work order(s) • {aircraftWorkOrders.length} total recorded for {aircraft.tailNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPendingWorkOrderDraft({
                aircraftId: aircraft.id,
                component: (selectedSubsystem as any) || 'Engine',
                description: `Scheduled inspection for ${aircraft.tailNumber} (${selectedSubsystem || 'Engine'})`,
                priority: aircraft.riskLevel === 'Critical' ? 'Critical' : 'High',
                maintenanceType: 'CORRECTIVE',
              });
              navigate('/maintenance');
            }}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow self-start sm:self-auto"
          >
            + New Work Order ({selectedSubsystem || 'Select Subsystem'})
          </button>
        </div>

        {aircraftWorkOrders.length === 0 ? (
          <div className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
            No MRO work orders recorded for {aircraft.tailNumber}.
          </div>
        ) : (
          <div className="space-y-3">
            {aircraftWorkOrders.map((wo) => (
              <div
                key={wo.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{wo.taskCode}</span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/20 font-bold">
                      {wo.component}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                      {wo.priority}
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-200 font-medium break-words">
                    {wo.taskDescription}
                  </p>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3">
                    <span>Technician: {wo.technician}</span>
                    <span>Due: {wo.dueDate}</span>
                    {wo.completedDate && <span>Completed: {wo.completedDate}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Update status for ${wo.taskCode}`}
                    value={wo.status}
                    onChange={(e) =>
                      updateMaintenanceStatus(wo.id, e.target.value as MaintenanceTask['status'])
                    }
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Deferred">Deferred</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explainable AI Panel for this aircraft */}
      {primaryPrediction && (
        <ExplainableAiPanel prediction={primaryPrediction} />
      )}
    </div>
  );
};
