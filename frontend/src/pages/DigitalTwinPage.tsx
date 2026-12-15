import React, { useState } from 'react';
import { useFleetStore } from '../store/useFleetStore';
import { AircraftSvg } from '../components/digital-twin/AircraftSvg';
import { Badge } from '../components/ui/Badge';
import { SubsystemName } from '../types/fleet';
import { 
  Boxes, 
  Layers, 
  Activity, 
  Zap, 
  Cpu, 
  ShieldCheck, 
  AlertTriangle,
  RefreshCw,
  Maximize2,
  Wrench,
  Camera
} from 'lucide-react';

import { SimulationControlPanel } from '../components/simulation/SimulationControlPanel';

export const DigitalTwinPage: React.FC = () => {
  const { fleet, selectedAircraftId, setSelectedAircraftId } = useFleetStore();
  const [selectedSubName, setSelectedSubName] = useState<SubsystemName | null>('Engine');
  const [viewMode, setViewMode] = useState<'schematic' | 'hangar'>('schematic');

  const aircraft = fleet.find((a) => a.id === selectedAircraftId) || fleet[0];
  const activeSubsystem = aircraft.subsystems.find((s) => s.name === selectedSubName) || aircraft.subsystems[0];

  return (
    <div className="space-y-8">
      {/* Simulation Control Panel */}
      <SimulationControlPanel />
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <Boxes className="w-6 h-6 text-emerald-500" />
            <span>Interactive Aircraft Digital Twin Operations Center</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            Addis Ababa MRO Bole Hub • Real-time 2D spatial telemetry mesh & physical structural isolation.
          </p>
        </div>

        {/* View Switcher & Target Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setViewMode('schematic')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all ${
                viewMode === 'schematic'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              2D Schematic Mesh
            </button>
            <button
              onClick={() => setViewMode('hangar')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all ${
                viewMode === 'hangar'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Industrial Hangar View
            </button>
          </div>

          <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900 p-1.5 px-3 rounded-2xl border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-bold">TAIL:</span>
            <select
              value={aircraft.id}
              onChange={(e) => setSelectedAircraftId(e.target.value)}
              className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs px-3 py-1 rounded-xl focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {fleet.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.tailNumber} ({a.model} — {a.airline})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Interactive Container: Switch between 2D Vector & Industrial Hangar Photos */}
      {viewMode === 'schematic' ? (
        <AircraftSvg
          subsystems={aircraft.subsystems}
          selectedSubsystem={selectedSubName}
          onSelectSubsystem={(name) => setSelectedSubName(name)}
          aircraftModel={aircraft.model}
          tailNumber={aircraft.tailNumber}
        />
      ) : (
        <div className="glass-panel rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  Addis Ababa MRO Industrial Structural Isolation ({aircraft.tailNumber})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live physical overhaul bay feed & structural overhead alignment
                </p>
              </div>
            </div>

            <Badge level={aircraft.riskLevel} size="md" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg group">
              <img
                src="/mro-hangar-crane.jpg"
                alt="Fuselage Structural Alignment"
                className="w-full h-64 object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-md px-3 py-1 rounded-xl border border-white/20 text-white text-xs font-mono font-bold">
                Addis Hangar 1 • Fuselage Crane Lift & Nose Alignment
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg group">
              <img
                src="/mro-heavy-assembly.jpg"
                alt="Airframe Heavy Overhaul Rig"
                className="w-full h-64 object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-md px-3 py-1 rounded-xl border border-white/20 text-white text-xs font-mono font-bold">
                Addis MRO Bay 2 • Heavy Structural Scaffolding & Wing Pylons
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Subsystem Inspector Panel */}
      {activeSubsystem && (
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  Subsystem Deep Drilldown: {activeSubsystem.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Telemetry Transducer Count: {activeSubsystem.sensorCount} Active Sensors
                </p>
              </div>
            </div>

            <Badge level={activeSubsystem.riskLevel} size="lg" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-50 dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400 font-bold">Health Index</span>
              <div className="text-3xl font-black font-mono-telemetry text-slate-900 dark:text-white">
                {activeSubsystem.healthPercentage}%
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full rounded-full ${
                    activeSubsystem.healthPercentage < 60
                      ? 'bg-red-500'
                      : activeSubsystem.healthPercentage < 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${activeSubsystem.healthPercentage}%` }}
                />
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400 font-bold">Operating Status</span>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">{activeSubsystem.status}</div>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block pt-1 font-medium">Trend: {activeSubsystem.trendIndicator}</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400 font-bold">Last Calibration</span>
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1">{activeSubsystem.lastCalibrated}</div>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block pt-1 font-medium">Sensors: {activeSubsystem.sensorCount} units</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400 font-bold">Diagnostic Notes</span>
              <p className="text-xs text-slate-700 dark:text-slate-300 italic mt-1 leading-snug">
                "{activeSubsystem.notes}"
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
