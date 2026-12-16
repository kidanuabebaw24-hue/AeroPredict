import React, { useState } from 'react';
import { useFleetStore } from '../store/useFleetStore';
import { MetricCard } from '../components/ui/MetricCard';
import { Badge } from '../components/ui/Badge';
import { motion } from 'framer-motion';
import { 
  Plane, 
  ShieldCheck, 
  AlertTriangle, 
  AlertOctagon, 
  Brain, 
  Wrench, 
  Activity, 
  ArrowRight,
  TrendingUp,
  Zap,
  Layers,
  MapPin,
  Moon,
  Sun
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { fleet, metrics, predictions, maintenanceTasks, setSelectedAircraftId } = useFleetStore();

  const [activeFlagshipIndex, setActiveFlagshipIndex] = useState<0 | 1>(0);

  // Flagships
  const flagshipA350 = fleet.find((a) => a.tailNumber === 'ET-ATY') || fleet[0];
  const flagshipB777 = fleet.find((a) => a.tailNumber === 'ET-ANN') || fleet[1];

  const currentHeroAircraft = activeFlagshipIndex === 0 ? flagshipA350 : flagshipB777;

  const criticalAircraft = fleet.filter((a) => a.riskLevel === 'Critical');
  const warningAircraft = fleet.filter((a) => a.riskLevel === 'Warning');

  // Sparklines
  const healthySpark = [34, 35, 36, 36, 35, 36, 36];
  const warningSpark = [12, 11, 10, 11, 10, 10, 10];
  const criticalSpark = [2, 3, 4, 3, 4, 4, 4];
  const totalSpark = [50, 50, 50, 50, 50, 50, 50];

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Hero Banner with Toggleable Background (Day A350 ET-ATY / Night B777 ET-ANN) */}
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 border border-slate-200 dark:border-slate-800 relative overflow-hidden group">
        {/* Background Aircraft Hero Image */}
        <div className="absolute inset-0 z-0 transition-opacity duration-700">
          <img
            src={activeFlagshipIndex === 0 ? '/ethiopian-a350.jpg' : '/ethiopian-b777.jpg'}
            alt={currentHeroAircraft.tailNumber}
            className="w-full h-full object-cover object-center opacity-30 dark:opacity-40 group-hover:scale-105 transition-transform duration-700 filter brightness-110"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 sm:via-white/90 to-white/40 sm:to-transparent dark:from-[#0B1220] dark:via-[#0B1220]/95 sm:dark:via-[#0B1220]/90 dark:to-[#0B1220]/40 sm:dark:to-transparent" />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 relative z-10">
          <div className="space-y-3 max-w-3xl min-w-0">
            {/* Ethiopian Tricolor Tag */}
            <div className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[10px] sm:text-xs font-mono font-bold max-w-full">
              <span className="flex items-center space-x-1 shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="w-2 h-2 rounded-full bg-yellow-400" />
                <span className="w-2 h-2 rounded-full bg-red-500" />
              </span>
              <span className="leading-tight">ETHIOPIAN AIRLINES MRO SERVICES — THE NEW SPIRIT OF AFRICA</span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              Ethiopian Airlines AeroPredict AI Operations Center
            </h1>

            <p className="text-xs md:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              Real-time MRO telemetry, GE90 & Rolls-Royce Trent engine predictive anomaly models, and automated remaining useful life (RUL) forecasting at Addis Ababa Bole Hub (ADD).
            </p>

            {/* Flagship Switcher Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-mono font-bold text-slate-500 mr-1 w-full sm:w-auto">SPOTLIGHT:</span>
              <button
                type="button"
                onClick={() => setActiveFlagshipIndex(0)}
                className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono font-bold flex items-center space-x-1.5 transition-all ${
                  activeFlagshipIndex === 0
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400'
                    : 'bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Sun className="w-3.5 h-3.5 shrink-0" />
                <span>ET-ATY (A350-900 Ertale)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveFlagshipIndex(1)}
                className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono font-bold flex items-center space-x-1.5 transition-all ${
                  activeFlagshipIndex === 1
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400'
                    : 'bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>ET-ANN (B777-200LR The Sahara)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dual Flagship Aircraft Showcase Grid (Airbus A350 & Boeing 777) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* Card 1: Airbus A350-900 ET-ATY "Ertale" */}
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between group min-w-0">
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
              <img
                src="/ethiopian-a350.jpg"
                alt="Ethiopian Airlines Airbus A350-900 ET-ATY Ertale"
                className="w-full h-40 sm:h-48 object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto bg-black/80 backdrop-blur-md px-3 py-1 rounded-xl border border-white/20 text-white text-[11px] sm:text-xs font-mono font-bold flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">ET-ATY • Airbus A350-900 "Ertale"</span>
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Airbus A350-900 (ET-ATY)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Intercontinental Flagship • Addis Bole Hub (ADD)
                </p>
              </div>
              <Badge level={flagshipA350.riskLevel} size="sm" />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 block font-bold">Health Score</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{flagshipA350.healthScore}%</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 block font-bold">Remaining RUL</span>
                <span className="text-slate-900 dark:text-white font-bold">{flagshipA350.remainingFlightHours} h</span>
              </div>
              <div className="col-span-2 sm:col-span-1 bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 block font-bold">Total Flight Hours</span>
                <span className="text-slate-900 dark:text-white font-bold">{flagshipA350.totalFlightHours.toLocaleString()} h</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedAircraftId(flagshipA350.id);
                navigate('/aircraft');
              }}
              className="w-full py-2.5 sm:py-2 bg-slate-100 dark:bg-slate-900 hover:bg-emerald-600 hover:text-white text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold font-mono flex items-center justify-center space-x-2 transition-all border border-slate-200 dark:border-slate-800"
            >
              <span>Inspect ET-ATY Digital Twin →</span>
            </button>
          </div>
        </div>

        {/* Card 2: Boeing 777-200LR ET-ANN "The Sahara" */}
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between group min-w-0">
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
              <img
                src="/ethiopian-b777.jpg"
                alt="Ethiopian Airlines Boeing 777-200LR ET-ANN The Sahara"
                className="w-full h-40 sm:h-48 object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto bg-black/80 backdrop-blur-md px-3 py-1 rounded-xl border border-white/20 text-white text-[11px] sm:text-xs font-mono font-bold flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse shrink-0" />
                <span className="truncate">ET-ANN • Boeing 777-200LR "The Sahara"</span>
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Boeing 777-200LR (ET-ANN)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Ultra Long-Range Flagship • GE90 Propulsion
                </p>
              </div>
              <Badge level={flagshipB777.riskLevel} size="sm" />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 block font-bold">Health Score</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{flagshipB777.healthScore}%</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 block font-bold">Remaining RUL</span>
                <span className="text-slate-900 dark:text-white font-bold">{flagshipB777.remainingFlightHours} h</span>
              </div>
              <div className="col-span-2 sm:col-span-1 bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[9px] uppercase text-slate-500 block font-bold">Total Flight Hours</span>
                <span className="text-slate-900 dark:text-white font-bold">{flagshipB777.totalFlightHours.toLocaleString()} h</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedAircraftId(flagshipB777.id);
                navigate('/aircraft');
              }}
              className="w-full py-2.5 sm:py-2 bg-slate-100 dark:bg-slate-900 hover:bg-blue-600 hover:text-white text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold font-mono flex items-center justify-center space-x-2 transition-all border border-slate-200 dark:border-slate-800"
            >
              <span>Inspect ET-ANN Digital Twin →</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <MetricCard
          title="Healthy Ethiopian Aircraft"
          value={metrics.healthyCount}
          icon={ShieldCheck}
          trend={+2.8}
          sparklineData={healthySpark}
          accentColor="emerald"
          subtitle="Nominal MRO telemetry"
        />
        <MetricCard
          title="Warning Status Aircraft"
          value={metrics.warningCount}
          icon={AlertTriangle}
          trend={-1.2}
          sparklineData={warningSpark}
          accentColor="amber"
          subtitle="Scheduled ground review"
        />
        <MetricCard
          title="Critical Status Aircraft"
          value={metrics.criticalCount}
          icon={AlertOctagon}
          trend={+0.5}
          sparklineData={criticalSpark}
          accentColor="red"
          subtitle="Addis MRO Priority Hangar 1"
        />
        <MetricCard
          title="Total Ethiopian Fleet Tracked"
          value={metrics.totalFleetCount}
          icon={Plane}
          trend={0.0}
          sparklineData={totalSpark}
          accentColor="blue"
          subtitle="100% telemetry online"
        />
      </div>

      {/* Real-Time MRO Work Order KPI Row (Synced from Backend) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div
          onClick={() => navigate('/maintenance')}
          className="glass-panel rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-emerald-500/40 transition-all"
        >
          <span className="text-[10px] font-mono uppercase text-slate-500 block">Total Work Orders</span>
          <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
            {metrics.totalWorkOrders ?? maintenanceTasks.length}
          </span>
        </div>
        <div
          onClick={() => navigate('/maintenance')}
          className="glass-panel rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-emerald-500/40 transition-all"
        >
          <span className="text-[10px] font-mono uppercase text-slate-500 block">Open Work Orders</span>
          <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400">
            {metrics.openWorkOrders ?? maintenanceTasks.filter((t) => t.status === 'Upcoming').length}
          </span>
        </div>
        <div
          onClick={() => navigate('/maintenance')}
          className="glass-panel rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-blue-500/40 transition-all"
        >
          <span className="text-[10px] font-mono uppercase text-slate-500 block">In Progress</span>
          <span className="text-xl font-black font-mono text-blue-600 dark:text-blue-400">
            {metrics.inProgressWorkOrders ?? maintenanceTasks.filter((t) => t.status === 'In Progress').length}
          </span>
        </div>
        <div
          onClick={() => navigate('/maintenance')}
          className="glass-panel rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-emerald-500/40 transition-all"
        >
          <span className="text-[10px] font-mono uppercase text-slate-500 block">Completed WOs</span>
          <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {metrics.completedWorkOrders ?? maintenanceTasks.filter((t) => t.status === 'Completed').length}
          </span>
        </div>
        <div
          onClick={() => navigate('/fleet')}
          className="glass-panel rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-amber-500/40 transition-all"
        >
          <span className="text-[10px] font-mono uppercase text-slate-500 block">Requiring Maint.</span>
          <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400">
            {metrics.aircraftRequiringMaintenance ?? 0}
          </span>
        </div>
        <div
          onClick={() => navigate('/maintenance')}
          className="glass-panel rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-red-500/40 transition-all"
        >
          <span className="text-[10px] font-mono uppercase text-slate-500 block">Critical Activity</span>
          <span className="text-xl font-black font-mono text-red-600 dark:text-red-400">
            {metrics.criticalMaintenanceCount ?? maintenanceTasks.filter((t) => t.priority === 'Critical' && t.status !== 'Completed').length}
          </span>
        </div>
      </div>

      {/* Main Grid: Fleet Status & High Priority Anomaly Predictions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        {/* Left Column: Immediate Attention Aircraft (2 cols) */}
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
                  <Layers className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>High Risk Ethiopian Aircraft Fleet</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aircraft requiring immediate borescope or scheduled ground maintenance at Addis MRO
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/fleet')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center space-x-1 shrink-0"
              >
                <span>View All 50 Aircraft</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Grid of Attention Aircraft Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[...criticalAircraft, ...warningAircraft].slice(0, 6).map((aircraft) => (
                <div
                  key={aircraft.id}
                  onClick={() => {
                    setSelectedAircraftId(aircraft.id);
                    navigate('/aircraft');
                  }}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 cursor-pointer transition-all duration-200 space-y-3 group min-w-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center space-x-2 truncate">
                        <span className="truncate">{aircraft.tailNumber} {aircraft.name ? `"${aircraft.name}"` : ''}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{aircraft.model} • {aircraft.airline}</div>
                    </div>
                    <Badge level={aircraft.riskLevel} size="sm" />
                  </div>

                  <div className="space-y-1.5 text-xs font-mono pt-1 border-t border-slate-200 dark:border-slate-800/80">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Health Score:</span>
                      <span className={`font-bold ${aircraft.healthScore < 60 ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`}>
                        {aircraft.healthScore}%
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Remaining RUL:</span>
                      <span className="text-slate-900 dark:text-slate-200 font-bold">{aircraft.remainingFlightHours} hrs</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Station Hub:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{aircraft.currentLocation.airport}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: AI Anomaly Alert Ticker */}
        <div className="space-y-6 min-w-0">
          <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
                <Brain className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Live AI Predictions</span>
              </h2>
              <button
                type="button"
                onClick={() => navigate('/predictions')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 shrink-0"
              >
                Inspect All
              </button>
            </div>

            <div className="space-y-3">
              {predictions
                .filter((p) => p.riskLevel === 'Critical' || p.riskLevel === 'Warning')
                .slice(0, 4)
                .map((pred) => (
                  <div
                    key={pred.id}
                    onClick={() => navigate('/predictions')}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-amber-500/40 cursor-pointer transition-all space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold">
                      <span className="text-slate-900 dark:text-white truncate">{pred.tailNumber} — {pred.component}</span>
                      <span className="text-red-600 dark:text-red-400 font-mono shrink-0">{pred.failureProbability}% Risk</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed font-medium">
                      {pred.recommendedAction}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span>RUL: {pred.remainingUsefulLife} hrs</span>
                      <span>Confidence: {pred.confidenceScore}%</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Latest Maintenance Activities (Synced) */}
          <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
                <Wrench className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Latest Maintenance Activities</span>
              </h2>
              <button
                type="button"
                onClick={() => navigate('/maintenance')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 shrink-0"
              >
                Open MRO Queue
              </button>
            </div>

            <div className="space-y-2.5">
              {maintenanceTasks.slice(0, 4).map((wo) => (
                <div
                  key={wo.id}
                  onClick={() => navigate('/maintenance')}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 cursor-pointer transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 truncate">
                      {wo.taskCode} • {wo.tailNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 text-[10px] font-bold shrink-0">
                      {wo.component}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 line-clamp-1 font-medium">
                    {wo.taskDescription}
                  </p>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>{wo.priority} Priority</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{wo.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
