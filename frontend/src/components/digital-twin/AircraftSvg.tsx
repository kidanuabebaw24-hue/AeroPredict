import React, { useState } from 'react';
import { SubsystemHealth, SubsystemName } from '../../types/fleet';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, AlertTriangle, AlertOctagon, Activity, Zap, Cpu } from 'lucide-react';

interface AircraftSvgProps {
  subsystems: SubsystemHealth[];
  selectedSubsystem: string | null;
  onSelectSubsystem: (name: SubsystemName | null) => void;
  aircraftModel?: string;
  tailNumber?: string;
}

export const AircraftSvg: React.FC<AircraftSvgProps> = ({
  subsystems,
  selectedSubsystem,
  onSelectSubsystem,
  aircraftModel = 'B787-8',
  tailNumber = 'N737AA'
}) => {
  const [hoveredSub, setHoveredSub] = useState<SubsystemHealth | null>(null);

  // Helper to find subsystem state by name
  const getSub = (name: SubsystemName): SubsystemHealth | undefined =>
    subsystems.find((s) => s.name === name);

  const getSubColor = (name: SubsystemName): string => {
    const s = getSub(name);
    if (!s) return '#10B981';
    if (s.riskLevel === 'Critical') return '#EF4444';
    if (s.riskLevel === 'Warning') return '#F59E0B';
    return '#10B981';
  };

  const getSubGlow = (name: SubsystemName): string => {
    const color = getSubColor(name);
    return `drop-shadow(0 0 8px ${color})`;
  };

  const handleSubClick = (name: SubsystemName) => {
    if (selectedSubsystem === name) {
      onSelectSubsystem(null);
    } else {
      onSelectSubsystem(name);
    }
  };

  return (
    <div className="relative w-full glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center min-h-[300px] sm:min-h-[460px] overflow-hidden group">
      {/* Background Grid & Radar Sweep Visual */}
      <div className="absolute inset-0 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />
      <div className="relative z-10 w-full flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center space-x-2">
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
          </span>
          <span className="text-[11px] sm:text-xs font-mono text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider">
            DIGITAL TWIN TELEMETRY MESH
          </span>
        </div>
        <span className="text-[11px] sm:text-xs font-mono text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 font-bold">
          {aircraftModel} — {tailNumber}
        </span>
      </div>

      {/* SVG Container */}
      <div className="relative w-full max-w-3xl my-2 sm:my-6 flex justify-center">
        <svg
          viewBox="0 0 1000 600"
          className="w-full h-auto max-h-[380px] drop-shadow-2xl select-none"
        >
          <defs>
            <linearGradient id="fuselageGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#334155" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#475569" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#334155" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="wingGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>

          {/* Main Fuselage Outline */}
          <path
            d="M 150 300 C 150 280, 220 270, 400 270 L 780 280 C 880 285, 930 295, 950 300 C 930 305, 880 315, 780 320 L 400 330 C 220 330, 150 320, 150 300 Z"
            fill="url(#fuselageGrad)"
            stroke="#64748B"
            strokeWidth="2"
          />

          {/* Wings */}
          <path
            d="M 450 270 L 320 60 L 420 60 L 580 270 Z"
            fill="url(#wingGrad)"
            stroke="#64748B"
            strokeWidth="2"
          />
          <path
            d="M 450 330 L 320 540 L 420 540 L 580 330 Z"
            fill="url(#wingGrad)"
            stroke="#64748B"
            strokeWidth="2"
          />

          {/* Horizontal Tail Stabilizers */}
          <path
            d="M 850 280 L 920 180 L 950 180 L 910 280 Z"
            fill="url(#wingGrad)"
            stroke="#64748B"
            strokeWidth="1.5"
          />
          <path
            d="M 850 320 L 920 420 L 950 420 L 910 320 Z"
            fill="url(#wingGrad)"
            stroke="#64748B"
            strokeWidth="1.5"
          />

          {/* Cockpit Windshield */}
          <path
            d="M 180 290 Q 160 300 180 310 L 220 308 L 220 292 Z"
            fill="#0EA5E9"
            opacity="0.8"
          />

          {/* HOTSPOT 1: Engine (Left & Right Turbofans) */}
          <g
            onClick={() => handleSubClick('Engine')}
            onMouseEnter={() => setHoveredSub(getSub('Engine') || null)}
            onMouseLeave={() => setHoveredSub(null)}
            className="cursor-pointer transition-all duration-300"
          >
            <rect
              x="360"
              y="110"
              width="90"
              height="40"
              rx="20"
              fill="#0F172A"
              stroke={getSubColor('Engine')}
              strokeWidth={selectedSubsystem === 'Engine' ? '4' : '2.5'}
              style={{ filter: getSubGlow('Engine') }}
            />
            <rect
              x="360"
              y="450"
              width="90"
              height="40"
              rx="20"
              fill="#0F172A"
              stroke={getSubColor('Engine')}
              strokeWidth={selectedSubsystem === 'Engine' ? '4' : '2.5'}
              style={{ filter: getSubGlow('Engine') }}
            />
            <circle cx="405" cy="130" r="12" fill={getSubColor('Engine')} opacity="0.4" />
            <circle cx="405" cy="470" r="12" fill={getSubColor('Engine')} opacity="0.4" />
            <text x="365" y="100" fill="#334155" className="dark:fill-slate-200" fontSize="12" fontFamily="monospace" fontWeight="bold">
              ENGINE 1
            </text>
            <text x="365" y="510" fill="#334155" className="dark:fill-slate-200" fontSize="12" fontFamily="monospace" fontWeight="bold">
              ENGINE 2
            </text>
          </g>

          {/* HOTSPOT 2: Landing Gear */}
          <g
            onClick={() => handleSubClick('Landing Gear')}
            onMouseEnter={() => setHoveredSub(getSub('Landing Gear') || null)}
            onMouseLeave={() => setHoveredSub(null)}
            className="cursor-pointer"
          >
            <circle
              cx="260"
              cy="300"
              r="16"
              fill="#0F172A"
              stroke={getSubColor('Landing Gear')}
              strokeWidth={selectedSubsystem === 'Landing Gear' ? '4' : '2'}
              style={{ filter: getSubGlow('Landing Gear') }}
            />
            <circle
              cx="500"
              cy="230"
              r="18"
              fill="#0F172A"
              stroke={getSubColor('Landing Gear')}
              strokeWidth={selectedSubsystem === 'Landing Gear' ? '4' : '2'}
              style={{ filter: getSubGlow('Landing Gear') }}
            />
            <circle
              cx="500"
              cy="370"
              r="18"
              fill="#0F172A"
              stroke={getSubColor('Landing Gear')}
              strokeWidth={selectedSubsystem === 'Landing Gear' ? '4' : '2'}
              style={{ filter: getSubGlow('Landing Gear') }}
            />
            <text x="470" y="200" fill="#334155" className="dark:fill-slate-300" fontSize="11" fontFamily="monospace" fontWeight="bold">
              LANDING GEAR
            </text>
          </g>

          {/* HOTSPOT 3: Fuel System */}
          <g
            onClick={() => handleSubClick('Fuel System')}
            onMouseEnter={() => setHoveredSub(getSub('Fuel System') || null)}
            onMouseLeave={() => setHoveredSub(null)}
            className="cursor-pointer"
          >
            <path
              d="M 430 180 L 370 120 L 410 120 L 470 180 Z"
              fill={getSubColor('Fuel System')}
              opacity="0.5"
              stroke={getSubColor('Fuel System')}
              strokeWidth={selectedSubsystem === 'Fuel System' ? '3' : '1.5'}
            />
            <path
              d="M 430 420 L 370 480 L 410 480 L 470 420 Z"
              fill={getSubColor('Fuel System')}
              opacity="0.5"
              stroke={getSubColor('Fuel System')}
              strokeWidth={selectedSubsystem === 'Fuel System' ? '3' : '1.5'}
            />
            <text x="320" y="190" fill="#334155" className="dark:fill-slate-300" fontSize="11" fontFamily="monospace" fontWeight="bold">
              FUEL TANKS
            </text>
          </g>

          {/* HOTSPOT 4: Avionics & Electrical */}
          <g
            onClick={() => handleSubClick('Avionics')}
            onMouseEnter={() => setHoveredSub(getSub('Avionics') || null)}
            onMouseLeave={() => setHoveredSub(null)}
            className="cursor-pointer"
          >
            <rect
              x="230"
              y="280"
              width="60"
              height="40"
              rx="6"
              fill="#0F172A"
              stroke={getSubColor('Avionics')}
              strokeWidth={selectedSubsystem === 'Avionics' ? '3' : '2'}
              style={{ filter: getSubGlow('Avionics') }}
            />
            <text x="235" y="270" fill="#0EA5E9" fontSize="11" fontFamily="monospace" fontWeight="bold">
              AVIONICS BAY
            </text>
          </g>

          {/* HOTSPOT 5: Hydraulic System */}
          <g
            onClick={() => handleSubClick('Hydraulic')}
            onMouseEnter={() => setHoveredSub(getSub('Hydraulic') || null)}
            onMouseLeave={() => setHoveredSub(null)}
            className="cursor-pointer"
          >
            <line
              x1="300"
              y1="300"
              x2="850"
              y2="300"
              stroke={getSubColor('Hydraulic')}
              strokeWidth={selectedSubsystem === 'Hydraulic' ? '5' : '3'}
              strokeDasharray="8 4"
              style={{ filter: getSubGlow('Hydraulic') }}
            />
            <text x="560" y="315" fill="#334155" className="dark:fill-slate-300" fontSize="11" fontFamily="monospace" fontWeight="bold">
              HYDRAULIC LOOP
            </text>
          </g>

          {/* HOTSPOT 6: Tail Controls */}
          <g
            onClick={() => handleSubClick('Tail Controls')}
            onMouseEnter={() => setHoveredSub(getSub('Tail Controls') || null)}
            onMouseLeave={() => setHoveredSub(null)}
            className="cursor-pointer"
          >
            <rect
              x="870"
              y="275"
              width="50"
              height="50"
              rx="8"
              fill="#0F172A"
              stroke={getSubColor('Tail Controls')}
              strokeWidth={selectedSubsystem === 'Tail Controls' ? '3' : '2'}
              style={{ filter: getSubGlow('Tail Controls') }}
            />
            <text x="860" y="265" fill="#334155" className="dark:fill-slate-300" fontSize="11" fontFamily="monospace" fontWeight="bold">
              TAIL / RUDDER
            </text>
          </g>

          {/* HOTSPOT 7: Battery Unit */}
          <g
            onClick={() => handleSubClick('Battery')}
            onMouseEnter={() => setHoveredSub(getSub('Battery') || null)}
            onMouseLeave={() => setHoveredSub(null)}
            className="cursor-pointer"
          >
            <rect
              x="320"
              y="285"
              width="45"
              height="30"
              rx="4"
              fill="#0F172A"
              stroke={getSubColor('Battery')}
              strokeWidth={selectedSubsystem === 'Battery' ? '3' : '2'}
              style={{ filter: getSubGlow('Battery') }}
            />
            <text x="320" y="330" fill="#334155" className="dark:fill-slate-300" fontSize="11" fontFamily="monospace" fontWeight="bold">
              MAIN BATTERY
            </text>
          </g>
        </svg>
      </div>

      {/* Legend / Status Badges */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs font-mono pt-3 border-t border-slate-200 dark:border-slate-800 w-full">
        {subsystems.map((sub) => {
          const isSelected = selectedSubsystem === sub.name;
          const isCrit = sub.riskLevel === 'Critical';
          const isWarn = sub.riskLevel === 'Warning';

          return (
            <button
              type="button"
              key={sub.id}
              onClick={() => handleSubClick(sub.name)}
              className={`flex items-center space-x-1.5 sm:space-x-2 px-2.5 sm:px-3 py-1.5 rounded-xl border transition-all duration-200 text-[11px] sm:text-xs ${
                isSelected
                  ? 'bg-blue-500/20 border-blue-500 text-blue-600 dark:text-white shadow-lg ring-1 ring-blue-500'
                  : 'bg-slate-100 dark:bg-slate-900/60 border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span
                className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 ${
                  isCrit ? 'bg-red-500 animate-ping' : isWarn ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
              />
              <span className="font-semibold">{sub.name}</span>
              <span className="text-slate-500 dark:text-slate-400 font-mono">({sub.healthPercentage}%)</span>
            </button>
          );
        })}
      </div>

      {/* Hover Popup Detail Card (desktop hover only; mobile uses tap -> Subsystem Inspector) */}
      <AnimatePresence>
        {hoveredSub && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="hidden sm:block absolute bottom-16 right-6 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-xs z-30 text-slate-900 dark:text-white pointer-events-none"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                {hoveredSub.name} Telemetry
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  hoveredSub.riskLevel === 'Critical'
                    ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                    : hoveredSub.riskLevel === 'Warning'
                    ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {hoveredSub.riskLevel}
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Health Index:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{hoveredSub.healthPercentage}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Active Sensors:</span>
                <span className="font-mono text-slate-700 dark:text-slate-200">{hoveredSub.sensorCount} units</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Status:</span>
                <span className="text-slate-800 dark:text-slate-200 font-medium">{hoveredSub.status}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pt-1.5 border-t border-slate-100 dark:border-slate-800 italic">
                {hoveredSub.notes}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
