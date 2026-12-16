import React, { useState, useMemo } from 'react';
import { TimeSeriesSensorPoint } from '../../types/fleet';
import { useThemeStore } from '../../store/useThemeStore';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { Activity, Flame, Gauge, Zap, Droplet, RefreshCw } from 'lucide-react';

interface LiveSensorChartProps {
  data: TimeSeriesSensorPoint[];
  aircraftId?: string;
}

type MetricKey = 'engineTemp' | 'oilPressure' | 'vibration' | 'fuelConsumption' | 'batteryVoltage' | 'hydraulicPressure';

interface MetricConfig {
  key: MetricKey;
  label: string;
  unit: string;
  color: string;
  icon: any;
  domain: [number | 'auto', number | 'auto'];
  threshold: number;
}

const METRIC_CONFIGS: MetricConfig[] = [
  { key: 'engineTemp', label: 'Engine Temp', unit: '°C', color: '#EF4444', icon: Flame, domain: [550, 750], threshold: 700 },
  { key: 'oilPressure', label: 'Oil Pressure', unit: 'PSI', color: '#F59E0B', icon: Gauge, domain: [45, 65], threshold: 50 },
  { key: 'vibration', label: 'Engine Vibration', unit: 'IPS', color: '#0EA5E9', icon: Activity, domain: [0.1, 0.8], threshold: 0.6 },
  { key: 'fuelConsumption', label: 'Fuel Flow', unit: 'kg/h', color: '#10B981', icon: Droplet, domain: [1800, 3000], threshold: 2800 },
  { key: 'batteryVoltage', label: 'Battery Voltage', unit: 'V', color: '#A855F7', icon: Zap, domain: [25, 30], threshold: 27.5 },
  { key: 'hydraulicPressure', label: 'Hydraulic Pressure', unit: 'PSI', color: '#2563EB', icon: Gauge, domain: [2700, 3200], threshold: 2850 }
];

export const LiveSensorChart: React.FC<LiveSensorChartProps> = React.memo(({ data, aircraftId }) => {
  const theme = useThemeStore((s) => s.theme);
  const [selectedMetricKey, setSelectedMetricKey] = useState<MetricKey>('engineTemp');
  const [timeRange, setTimeRange] = useState<'1H' | '6H' | '24H'>('24H');

  const currentConfig = METRIC_CONFIGS.find((c) => c.key === selectedMetricKey)!;

  // Filter slice according to time preset
  const filteredData = useMemo(
    () =>
      timeRange === '1H'
        ? data.slice(-4)
        : timeRange === '6H'
        ? data.slice(-10)
        : data,
    [data, timeRange]
  );

  const latestVal = filteredData[filteredData.length - 1]?.[selectedMetricKey] ?? 0;
  const isDark = theme === 'dark';

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-5 sm:space-y-6">
      {/* Header with Metric Selector Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Real-Time Sensor Telemetry Stream
            </h3>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
            Continuous high-frequency transducer sampling • Synchronized timestamped metrics
          </p>
        </div>

        {/* Time Preset Zoom Selectors */}
        <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono">
          {(['1H', '6H', '24H'] as const).map((range) => (
            <button
              type="button"
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1.5 sm:py-1 rounded-lg font-semibold transition-all ${
                timeRange === range
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Metric Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-2.5">
        {METRIC_CONFIGS.map((config) => {
          const Icon = config.icon;
          const isSelected = selectedMetricKey === config.key;
          const val = data[data.length - 1]?.[config.key] ?? 0;

          return (
            <button
              type="button"
              key={config.key}
              onClick={() => setSelectedMetricKey(config.key)}
              className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all duration-200 min-w-0 ${
                isSelected
                  ? 'bg-blue-50 dark:bg-slate-800 border-blue-500 ring-1 ring-blue-500 shadow-md'
                  : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Icon className="w-4 h-4 shrink-0" style={{ color: config.color }} />
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold">{config.unit}</span>
              </div>
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                {config.label}
              </div>
              <div className="text-xs sm:text-sm font-bold font-mono-telemetry text-slate-900 dark:text-white mt-0.5 truncate">
                {val}
              </div>
            </button>
          );
        })}
      </div>

      {/* Chart Display Container */}
      <div className="relative w-full bg-slate-50 dark:bg-slate-950/40 rounded-xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/80 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 font-bold">
          <span>{currentConfig.label}</span>
          <div className="flex items-center space-x-2">
            <span>LIVE VALUE:</span>
            <span className="text-sm sm:text-base font-bold font-mono-telemetry" style={{ color: currentConfig.color }}>
              {latestVal} {currentConfig.unit}
            </span>
          </div>
        </div>

        <div className="w-full h-56 sm:h-72 md:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filteredData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id={`gradient-${selectedMetricKey}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={currentConfig.color} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={currentConfig.color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} vertical={false} />
              <XAxis
                dataKey="timeLabel"
                stroke={isDark ? '#64748B' : '#94A3B8'}
                fontSize={10}
                tickLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke={isDark ? '#64748B' : '#94A3B8'}
                fontSize={10}
                width={52}
                domain={currentConfig.domain}
                tickLine={false}
                unit={` ${currentConfig.unit}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                  borderRadius: '0.75rem',
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace'
                }}
                formatter={(value: any) => [`${value} ${currentConfig.unit}`, currentConfig.label]}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <Area
                type="monotone"
                dataKey={selectedMetricKey}
                name={`${currentConfig.label} (${currentConfig.unit})`}
                stroke={currentConfig.color}
                strokeWidth={3}
                fillOpacity={1}
                fill={`url(#gradient-${selectedMetricKey})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
});
