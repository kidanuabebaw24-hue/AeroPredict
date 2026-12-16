import React, { useEffect, useRef, useState } from 'react';
import { useFleetStore } from '../../store/useFleetStore';
import simulationApi, { ScenarioTypeBackend } from '../../api/simulationApi';
import { TelemetryUpdatePayload } from '../../hooks/useTelemetrySocket';
import { Badge } from '../ui/Badge';
import { 
  Play, 
  Pause, 
  Square, 
  Radio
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

interface LocalSimPhysicsState {
  aircraftId: string;
  sessionId: string;
  scenario: ScenarioTypeBackend;
  tick: number;
  engineTemperature: number;
  oilPressure: number;
  engineVibration: number;
  batteryVoltage: number;
  hydraulicPressure: number;
  fuelFlow: number;
  exhaustGasTemp: number;
  hydraulicTemperature: number;
}

function createLocalSimState(aircraftId: string, scenario: ScenarioTypeBackend): LocalSimPhysicsState {
  const base: LocalSimPhysicsState = {
    aircraftId,
    sessionId: `local-sim-${Date.now()}`,
    scenario,
    tick: 0,
    engineTemperature: 87,
    oilPressure: 45,
    engineVibration: 0.25,
    batteryVoltage: 28.0,
    hydraulicPressure: 3000,
    fuelFlow: 2400,
    exhaustGasTemp: 620,
    hydraulicTemperature: 68,
  };
  if (scenario === 'ENGINE_BEARING_DEGRADATION') {
    base.engineTemperature = 85;
    base.engineVibration = 0.2;
    base.exhaustGasTemp = 618;
  } else if (scenario === 'BATTERY_DEGRADATION') {
    base.batteryVoltage = 28.2;
  } else if (scenario === 'ENGINE_OVERHEATING') {
    base.engineTemperature = 88;
    base.oilPressure = 44;
    base.engineVibration = 0.28;
    base.exhaustGasTemp = 622;
  }
  return base;
}

function stepLocalPhysics(s: LocalSimPhysicsState): TelemetryUpdatePayload {
  s.tick += 1;
  const jitter = (amp: number) => (Math.random() - 0.5) * 2 * amp;

  switch (s.scenario) {
    case 'ENGINE_BEARING_DEGRADATION':
      s.engineTemperature = Math.min(130, s.engineTemperature + 0.5 + jitter(0.8));
      s.oilPressure = Math.max(15, s.oilPressure - 0.35 + jitter(0.4));
      s.engineVibration = Math.min(1.5, s.engineVibration + 0.014 + jitter(0.008));
      s.exhaustGasTemp = Math.min(820, s.exhaustGasTemp + 1.8 + jitter(2));
      s.fuelFlow = Math.min(3400, s.fuelFlow + 5 + jitter(40));
      break;
    case 'HYDRAULIC_LEAK':
      s.hydraulicPressure = Math.max(1500, s.hydraulicPressure - 16 + jitter(15));
      s.hydraulicTemperature = Math.min(115, s.hydraulicTemperature + 0.25 + jitter(0.4));
      break;
    case 'BATTERY_DEGRADATION':
      s.batteryVoltage = Math.max(20, s.batteryVoltage - 0.06 + jitter(0.03));
      break;
    case 'FUEL_SYSTEM_DEGRADATION':
      s.engineTemperature = Math.min(115, s.engineTemperature + 0.2 + jitter(1.5));
      s.engineVibration = Math.min(0.9, s.engineVibration + 0.003 + jitter(0.015));
      s.fuelFlow = Math.max(1200, Math.min(3600, s.fuelFlow + jitter(450)));
      break;
    case 'ENGINE_OVERHEATING':
      s.engineTemperature = Math.min(140, s.engineTemperature + 0.9 + jitter(0.6));
      s.oilPressure = Math.max(20, s.oilPressure - 0.1 + jitter(0.3));
      s.engineVibration = Math.min(1.2, s.engineVibration + 0.004 + jitter(0.01));
      s.exhaustGasTemp = Math.min(860, s.exhaustGasTemp + 2.5 + jitter(2));
      break;
    case 'NORMAL_FLIGHT':
    default:
      s.engineTemperature = Math.max(82, Math.min(92, s.engineTemperature + jitter(1.2)));
      s.oilPressure = Math.max(41, Math.min(49, s.oilPressure + jitter(0.8)));
      s.engineVibration = Math.max(0.18, Math.min(0.32, s.engineVibration + jitter(0.015)));
      s.batteryVoltage = Math.max(27.6, Math.min(28.5, s.batteryVoltage + jitter(0.08)));
      s.hydraulicPressure = Math.max(2920, Math.min(3080, s.hydraulicPressure + jitter(25)));
      s.fuelFlow = Math.max(2250, Math.min(2550, s.fuelFlow + jitter(60)));
      break;
  }

  let score = 100;
  if (s.engineTemperature > 92) score -= (s.engineTemperature - 92) * 2.5;
  if (s.oilPressure < 40) score -= (40 - s.oilPressure) * 2.2;
  if (s.engineVibration > 0.35) score -= (s.engineVibration - 0.35) * 90;
  if (s.hydraulicPressure < 2850) score -= ((2850 - s.hydraulicPressure) / 1000) * 65;
  if (s.batteryVoltage < 27.2) score -= (27.2 - s.batteryVoltage) * 20;
  score = Math.max(15, Math.min(100, Math.round(score)));

  const status: 'HEALTHY' | 'WARNING' | 'CRITICAL' =
    score >= 80 ? 'HEALTHY' : score >= 50 ? 'WARNING' : 'CRITICAL';
  const riskScore = Math.max(5, Math.min(99, 100 - score));

  return {
    aircraftId: s.aircraftId,
    sessionId: s.sessionId,
    scenario: s.scenario,
    tick: s.tick,
    timestamp: new Date().toISOString(),
    engineTemperature: Number(s.engineTemperature.toFixed(2)),
    oilPressure: Number(s.oilPressure.toFixed(2)),
    engineVibration: Number(s.engineVibration.toFixed(4)),
    fuelFlow: Number(s.fuelFlow.toFixed(1)),
    batteryVoltage: Number(s.batteryVoltage.toFixed(2)),
    hydraulicPressure: Number(s.hydraulicPressure.toFixed(1)),
    altitude: 36000,
    airspeed: 485,
    outsideTemperature: -52,
    exhaustGasTemp: Number(s.exhaustGasTemp.toFixed(1)),
    hydraulicTemperature: Number(s.hydraulicTemperature.toFixed(2)),
    health: { score, status },
    prediction:
      s.tick % 10 === 0
        ? {
            riskScore,
            riskLevel: status === 'CRITICAL' ? 'CRITICAL' : status === 'WARNING' ? 'HIGH' : 'LOW',
            failureType: s.scenario,
            estimatedRemainingHours: Math.max(12, Math.round(score * 8)),
            recommendedAction:
              status === 'HEALTHY'
                ? 'Continue standard cruise monitoring.'
                : `Schedule Addis MRO inspection for ${s.scenario.replace(/_/g, ' ').toLowerCase()}.`,
          }
        : null,
  };
}

export const SimulationControlPanel: React.FC = () => {
  const fleet = useFleetStore((s) => s.fleet);
  const selectedAircraftId = useFleetStore((s) => s.selectedAircraftId);
  const setSelectedAircraftId = useFleetStore((s) => s.setSelectedAircraftId);
  const handleSocketTelemetry = useFleetStore((s) => s.handleSocketTelemetry);

  const [selectedScenario, setSelectedScenario] = useState<ScenarioTypeBackend>('ENGINE_BEARING_DEGRADATION');
  const [speed, setSpeed] = useState<number>(10);
  const [simState, setSimState] = useState<'stopped' | 'starting' | 'running' | 'paused' | 'error'>('stopped');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('Simulation Ready');

  const localTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const localPhysicsRef = useRef<LocalSimPhysicsState | null>(null);

  const selectedAircraft = fleet.find((a) => a.id === selectedAircraftId) || fleet[0];

  const clearLocalTimer = () => {
    if (localTimerRef.current) {
      clearInterval(localTimerRef.current);
      localTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearLocalTimer();
  }, []);

  const runLocalInterval = (intervalSpeed: number) => {
    clearLocalTimer();
    const intervalMs = Math.max(100, Math.round(1000 / intervalSpeed));
    localTimerRef.current = setInterval(() => {
      if (!localPhysicsRef.current) return;
      if (!useFleetStore.getState().isLiveSimulating) {
        useFleetStore.setState({ isLiveSimulating: true });
      }
      const payload = stepLocalPhysics(localPhysicsRef.current);
      handleSocketTelemetry(payload);
    }, intervalMs);
  };

  const startLocalFallback = (scenario: ScenarioTypeBackend, simSpeed: number) => {
    const state = createLocalSimState(selectedAircraft.id, scenario);
    localPhysicsRef.current = state;
    setIsLocalMode(true);
    setSessionId(state.sessionId);
    setSimState('running');
    setStatusMessage(`Simulation RUNNING (Local Physics): ${scenario} (${simSpeed}x speed)`);
    if (!useFleetStore.getState().isLiveSimulating) {
      useFleetStore.setState({ isLiveSimulating: true });
    }
    handleSocketTelemetry(stepLocalPhysics(state));
    runLocalInterval(simSpeed);
  };

  const handleStart = async () => {
    setSimState('starting');
    setStatusMessage('Starting simulation session on backend...');
    try {
      const res = await simulationApi.start(selectedAircraft.id, selectedScenario, speed);
      if (res.success && res.data) {
        clearLocalTimer();
        setIsLocalMode(false);
        setSessionId(res.data.sessionId);
        setSimState('running');
        if (!useFleetStore.getState().isLiveSimulating) {
          useFleetStore.setState({ isLiveSimulating: true });
        }
        setStatusMessage(`Simulation RUNNING: ${selectedScenario} (${speed}x speed)`);
      } else {
        setSimState('error');
        setStatusMessage('Backend returned error starting simulation.');
      }
    } catch (err: any) {
      // Automatically fall back to client-side physics simulation if backend is unreachable
      if (!err?.response) {
        startLocalFallback(selectedScenario, speed);
        return;
      }
      setSimState('error');
      setStatusMessage(err?.response?.data?.message || err?.message || 'Failed to start simulation session');
    }
  };

  const handlePause = async () => {
    if (!sessionId) return;
    if (isLocalMode) {
      clearLocalTimer();
      setSimState('paused');
      setStatusMessage('Simulation PAUSED (Local Physics)');
      return;
    }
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
    if (isLocalMode) {
      setSimState('running');
      setStatusMessage(`Simulation RESUMED (Local Physics, ${speed}x speed)`);
      runLocalInterval(speed);
      return;
    }
    try {
      await simulationApi.resume(sessionId);
      setSimState('running');
      setStatusMessage('Simulation RESUMED');
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleStop = async () => {
    if (isLocalMode) {
      clearLocalTimer();
      localPhysicsRef.current = null;
      setIsLocalMode(false);
      setSimState('stopped');
      setSessionId(null);
      setStatusMessage('Simulation STOPPED');
      return;
    }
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

  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    if (isLocalMode && simState === 'running') {
      runLocalInterval(newSpeed);
      setStatusMessage(`Simulation RUNNING (Local Physics): ${selectedScenario} (${newSpeed}x speed)`);
    }
  };

  const handleChangeScenario = async (scenario: ScenarioTypeBackend) => {
    setSelectedScenario(scenario);
    if (simState === 'running' && selectedAircraft) {
      if (isLocalMode) {
        startLocalFallback(scenario, speed);
        return;
      }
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

  const statusBadgeClass =
    simState === 'running'
      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      : simState === 'paused'
      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
      : simState === 'error'
      ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30'
      : simState === 'starting'
      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'
      : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30';

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-start sm:items-center space-x-3 min-w-0">
          <div className="p-2 sm:p-2.5 bg-gradient-to-tr from-emerald-600 to-yellow-500 rounded-2xl text-white shadow-lg shrink-0">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight flex flex-wrap items-center gap-2">
              <span>Aircraft Telemetry Simulation Center</span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border uppercase ${statusBadgeClass}`}>
                {simState}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Inject failure degradation physics into Neon PostgreSQL & stream real-time WebSocket telemetry.
            </p>
          </div>
        </div>

        {/* Status indicator badge */}
        <div className="flex items-center sm:justify-end sm:max-w-md min-w-0">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-bold text-left sm:text-right break-words">{statusMessage}</span>
        </div>
      </div>

      {/* Target Aircraft & Speed Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="min-w-0">
          <label className="block text-xs font-mono text-slate-500 dark:text-slate-400 font-bold uppercase mb-1">
            Target Aircraft
          </label>
          <select
            aria-label="Target simulation aircraft"
            value={selectedAircraft.id}
            onChange={(e) => setSelectedAircraftId(e.target.value)}
            disabled={simState === 'running'}
            className="w-full max-w-full min-w-0 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-xs p-2.5 rounded-xl focus:outline-none focus:border-emerald-500 disabled:opacity-50 cursor-pointer"
          >
            {fleet.map((a) => (
              <option key={a.id} value={a.id}>
                {a.tailNumber} ({a.model} — {a.airline}) [{a.riskLevel}]
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label className="block text-xs font-mono text-slate-500 dark:text-slate-400 font-bold uppercase mb-1">
            Simulation Speed Multiplier
          </label>
          <div className="flex items-center space-x-1 sm:space-x-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {[1, 2, 5, 10, 20].map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => handleSpeedChange(s)}
                className={`flex-1 py-1.5 sm:py-1 rounded-lg text-xs font-mono font-bold transition-all ${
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
        <div className="min-w-0">
          <label className="block text-xs font-mono text-slate-500 dark:text-slate-400 font-bold uppercase mb-1">
            Execution Controls
          </label>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            {simState === 'stopped' || simState === 'error' ? (
              <button
                type="button"
                onClick={handleStart}
                className="flex-1 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow-lg shadow-emerald-600/30"
              >
                <Play className="w-4 h-4" />
                <span>START SIMULATION</span>
              </button>
            ) : simState === 'running' ? (
              <>
                <button
                  type="button"
                  onClick={handlePause}
                  className="flex-1 py-2.5 sm:py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
                >
                  <Pause className="w-4 h-4" />
                  <span>PAUSE</span>
                </button>
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex-1 py-2.5 sm:py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
                >
                  <Square className="w-4 h-4" />
                  <span>STOP</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleResume}
                  className="flex-1 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
                >
                  <Play className="w-4 h-4" />
                  <span>RESUME</span>
                </button>
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex-1 py-2.5 sm:py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center space-x-1.5 transition-all shadow"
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
