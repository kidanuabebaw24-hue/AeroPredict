import React, { useState } from 'react';
import { useFleetStore } from '../../store/useFleetStore';
import simulationApi, { ScenarioTypeBackend } from '../../api/simulationApi';
import { Badge } from '../ui/Badge';
import { 
  Play, 
  Pause, 
  Square, 
  FastForward, 
  Activity, 
  AlertTriangle, 
  Radio,
  Sliders,
  Cpu,
  Layers,
  Zap,
  CheckCircle2
} from 'lucide-react';

const SCENARIOS: Array<{ id: ScenarioTypeBackend; label: string; description: string; riskType: 'Healthy' | 'Warning' | 'Critical' }> = [
  {
    id: 'NORMAL_FLIGHT',
    label: 'Normal Flight Operations',
    description: 'Standard cruise telemetry with nominal sensors (Engine Temp ~87°C, Oil Pressure ~45 PSI, Vibration ~0.25 g)',
    riskType: 'Healthy',
  },
  {
    id: 'ENGINE_BEARING_DEGRADATION',
    label: 'Engine Bearing Degradation',
    description: 'Progressive mechanical bearing wear: rising engine vibration, increasing temperature, and dropping oil pressure.',
    riskType: 'Critical',
  },
  {
    id: 'HYDRAULIC_LEAK',
    label: 'Hydraulic System Leak',
    description: 'Slow fluid pressure drop in main hydraulic lines (Pressure drops from 3000 PSI toward 2000 PSI).',
    riskType: 'Warning',
  },
  {
    id: 'BATTERY_DEGRADATION',
    label: 'Battery Cell Degradation',
    description: 'Gradual loss of electrical storage capacity (Voltage drops from 28.2V toward 24V).',
    riskType: 'Warning',
  },
  {
    id: 'FUEL_SYSTEM_DEGRADATION',
    label: 'Fuel System Instability',
    description: 'Erratic fuel delivery flow with fluctuating burn rates and slight thermal buildup.',
    riskType: 'Warning',
  },
  {
    id: 'ENGINE_OVERHEATING',
    label: 'Engine Thermal Overheating',
    description: 'Thermal runaway event causing engine temperature to spike rapidly above 100°C.',
    riskType: 'Critical',
  },
];

export const SimulationControlPanel: React.FC = () => {
  const { fleet, selectedAircraftId, setSelectedAircraftId } = useFleetStore();

  const [selectedScenario, setSelectedScenario] = useState<ScenarioTypeBackend>('ENGINE_BEARING_DEGRADATION');
  const [speed, setSpeed] = useState<number>(10);
  const [simState, setSimState] = useState<'stopped' | 'starting' | 'running' | 'paused' | 'error'>('stopped');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Simulation Ready');

  const selectedAircraft = fleet.find((a) => a.id === selectedAircraftId) || fleet[0];

  const handleStart = async () => {
    setSimState('starting');
    setStatusMessage('Starting simulation session on backend...');
    try {
      const res = await simulationApi.start(selectedAircraft.id, selectedScenario, speed);
      if (res.success && res.data) {
        setSessionId(res.data.sessionId);
        setSimState('running');
        setStatusMessage(`Simulation RUNNING: ${selectedScenario} (${speed}x speed)`);
      } else {
        setSimState('error');
        setStatusMessage('Backend returned error starting simulation.');
      }
    } catch (err: any) {
      setSimState('error');
      setStatusMessage(err?.response?.data?.message || err?.message || 'Failed to start simulation session');
    }
  };

  const handlePause = async () => {
    if (!sessionId) return;
    try {
      await simulationApi.pause(sessionId);
      setSimState('paused');
      setStatusMessage('Simulation PAUSED');
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleResume = async () => {
    if (!sessionId) return;
    try {
      await simulationApi.resume(sessionId);
      setSimState('running');
      setStatusMessage('Simulation RESUMED');
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleStop = async () => {
    if (!sessionId) return;
    try {
      await simulationApi.stop(sessionId);
      setSimState('stopped');
      setSessionId(null);
      setStatusMessage('Simulation STOPPED');
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleChangeScenario = async (scenario: ScenarioTypeBackend) => {
    setSelectedScenario(scenario);
    if (simState === 'running' && selectedAircraft) {
      try {
        const res = await simulationApi.changeScenario(selectedAircraft.id, scenario, speed);
        if (res.success && res.data) {
          setSessionId(res.data.sessionId);
          setStatusMessage(`Scenario changed to: ${scenario}`);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-tr from-emerald-600 to-yellow-500 rounded-2xl text-white shadow-lg">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <span>Aircraft Telemetry Simulation Center</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/30 uppercase">
                {simState}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Inject failure degradation physics into Neon PostgreSQL & stream real-time WebSocket telemetry.
            </p>
          </div>
        </div>

        {/* Status indicator badge */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-bold">{statusMessage}</span>
        </div>
      </div>

      {/* Target Aircraft & Speed Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-mono text-slate-500 dark:text-slate-400 font-bold uppercase mb-1">
            Target Aircraft
          </label>
          <select
            value={selectedAircraft.id}
            onChange={(e) => setSelectedAircraftId(e.target.value)}
            disabled={simState === 'running'}
            className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-xs p-2.5 rounded-xl focus:outline-none focus:border-emerald-500 disabled:opacity-50 cursor-pointer"
          >
            {fleet.map((a) => (
              <option key={a.id} value={a.id}>
                {a.tailNumber} ({a.model} — {a.airline}) [{a.riskLevel}]
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-mono text-slate-500 dark:text-slate-400 font-bold uppercase mb-1">
            Simulation Speed Multiplier
          </label>
          <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {[1, 2, 5, 10, 20].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`flex-1 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                  speed === s
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Action Controls */}
        <div>
          <label className="block text-xs font-mono text-slate-500 dark:text-slate-400 font-bold uppercase mb-1">
            Execution Controls
          </label>
          <div className="flex items-center space-x-2">
            {simState === 'stopped' || simState === 'error' ? (
              <button
                onClick={handleStart}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow-lg shadow-emerald-600/30"
              >
                <Play className="w-4 h-4" />
                <span>START SIMULATION</span>
              </button>
            ) : simState === 'running' ? (
              <>
                <button
                  onClick={handlePause}
                  className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
                >
                  <Pause className="w-4 h-4" />
                  <span>PAUSE</span>
                </button>
                <button
                  onClick={handleStop}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
                >
                  <Square className="w-4 h-4" />
                  <span>STOP</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleResume}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
                >
                  <Play className="w-4 h-4" />
                  <span>RESUME</span>
                </button>
                <button
                  onClick={handleStop}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
                >
                  <Square className="w-4 h-4" />
                  <span>STOP</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Scenario Selection Grid */}
      <div className="space-y-3">
        <label className="block text-xs font-mono text-slate-500 dark:text-slate-400 font-bold uppercase">
          Select Failure Scenario
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SCENARIOS.map((sc) => {
            const isSelected = selectedScenario === sc.id;

            return (
              <div
                key={sc.id}
                onClick={() => handleChangeScenario(sc.id)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all duration-200 space-y-1.5 ${
                  isSelected
                    ? 'bg-emerald-50 dark:bg-slate-800/90 border-emerald-500 ring-2 ring-emerald-500/40 shadow-lg'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">{sc.label}</span>
                  <Badge level={sc.riskType} size="sm" showIcon={false} />
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug font-medium">
                  {sc.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SimulationControlPanel;
