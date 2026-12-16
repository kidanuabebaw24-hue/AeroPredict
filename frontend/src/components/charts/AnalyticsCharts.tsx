import React, { useMemo } from 'react';
import { useThemeStore } from '../../store/useThemeStore';
import { useFleetStore } from '../../store/useFleetStore';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  RadarChart, 
  Radar, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';

const MONTHLY_FAILURES_DATA = [
  { month: 'Jan', predicted: 12, actualPrevented: 11, unscheduled: 1 },
  { month: 'Feb', predicted: 14, actualPrevented: 14, unscheduled: 0 },
  { month: 'Mar', predicted: 18, actualPrevented: 17, unscheduled: 1 },
  { month: 'Apr', predicted: 15, actualPrevented: 15, unscheduled: 0 },
  { month: 'May', predicted: 22, actualPrevented: 21, unscheduled: 1 },
  { month: 'Jun', predicted: 19, actualPrevented: 19, unscheduled: 0 },
  { month: 'Jul', predicted: 25, actualPrevented: 24, unscheduled: 1 }
];

const COMPONENT_FAILURE_DIST = [
  { name: 'Engine (Turbine/EGT)', value: 35, color: '#2563EB' },
  { name: 'Hydraulic Systems', value: 25, color: '#0EA5E9' },
  { name: 'Landing Gear & Brakes', value: 20, color: '#F59E0B' },
  { name: 'Electrical & Avionics', value: 12, color: '#10B981' },
  { name: 'Fuel Systems & Pumps', value: 8, color: '#A855F7' }
];

const MAINTENANCE_COST_DATA = [
  { month: 'Jan', reactiveCost: 450000, predictiveCost: 180000, savings: 270000 },
  { month: 'Feb', reactiveCost: 520000, predictiveCost: 195000, savings: 325000 },
  { month: 'Mar', reactiveCost: 610000, predictiveCost: 210000, savings: 400000 },
  { month: 'Apr', reactiveCost: 480000, predictiveCost: 175000, savings: 305000 },
  { month: 'May', reactiveCost: 690000, predictiveCost: 230000, savings: 460000 },
  { month: 'Jun', reactiveCost: 580000, predictiveCost: 200000, savings: 380000 },
  { month: 'Jul', reactiveCost: 740000, predictiveCost: 240000, savings: 500000 }
];

const RADAR_ACCURACY_DATA = [
  { subject: 'Engine Anomaly', score: 98.6, benchmark: 90 },
  { subject: 'Hydraulic Decay', score: 96.4, benchmark: 88 },
  { subject: 'Avionics Bus', score: 99.1, benchmark: 92 },
  { subject: 'Brake Temp', score: 95.8, benchmark: 85 },
  { subject: 'Fuel Flow', score: 97.2, benchmark: 89 },
  { subject: 'Battery Degradation', score: 99.4, benchmark: 94 }
];

export const MonthlyFailuresChart: React.FC = () => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-300">
          Monthly Failure Mitigation & Prevention
        </h3>
        <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">96.8% Success Rate</span>
      </div>
      <div className="h-60 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={MONTHLY_FAILURES_DATA} margin={{ top: 5, right: 8, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} vertical={false} />
            <XAxis dataKey="month" stroke={isDark ? '#64748B' : '#94A3B8'} fontSize={10} />
            <YAxis stroke={isDark ? '#64748B' : '#94A3B8'} fontSize={10} width={36} />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
                borderRadius: '8px',
                color: isDark ? '#FFF' : '#0F172A',
                boxShadow: '0 8px 20px rgba(0,0,0,0.12)'
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
            <Bar dataKey="actualPrevented" name="AI Prevented Failures" fill="#10B981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="unscheduled" name="Unscheduled Groundings" fill="#EF4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const ComponentFailureDistributionChart: React.FC = () => {
  const { theme } = useThemeStore();
  const { reliabilityAnalytics, maintenanceTasks } = useFleetStore();
  const isDark = theme === 'dark';

  const chartData = useMemo(() => {
    if (reliabilityAnalytics?.subsystemDistribution && reliabilityAnalytics.subsystemDistribution.length > 0) {
      return reliabilityAnalytics.subsystemDistribution;
    }
    if (maintenanceTasks.length > 0) {
      const palette = ['#2563EB', '#0EA5E9', '#F59E0B', '#10B981', '#A855F7', '#EC4899'];
      const counts = new Map<string, number>();
      for (const t of maintenanceTasks) {
        counts.set(t.component, (counts.get(t.component) || 0) + 1);
      }
      return Array.from(counts.entries()).map(([name, value], idx) => ({
        name,
        value,
        color: palette[idx % palette.length],
      }));
    }
    return COMPONENT_FAILURE_DIST;
  }, [reliabilityAnalytics, maintenanceTasks]);

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 min-w-0">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-300">
        Subsystem Work Order & Anomaly Distribution
      </h3>
      <div className="h-64 sm:h-72 flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="44%"
              innerRadius={48}
              outerRadius={76}
              paddingAngle={5}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
                borderRadius: '8px',
                color: isDark ? '#FFF' : '#0F172A',
                boxShadow: '0 8px 20px rgba(0,0,0,0.12)'
              }}
            />
            <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const MaintenanceCostSavingsChart: React.FC = () => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-300">
          Predictive Maintenance Cost vs Reactive Avoidance ($)
        </h3>
        <span className="text-xs font-mono text-blue-600 dark:text-blue-400 font-bold">$2.64M YTD Cumulative Savings</span>
      </div>
      <div className="h-60 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={MAINTENANCE_COST_DATA} margin={{ top: 5, right: 8, left: -4, bottom: 5 }}>
            <defs>
              <linearGradient id="colorSavings" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.5} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} vertical={false} />
            <XAxis dataKey="month" stroke={isDark ? '#64748B' : '#94A3B8'} fontSize={10} />
            <YAxis stroke={isDark ? '#64748B' : '#94A3B8'} fontSize={10} width={44} tickFormatter={(val) => `$${val / 1000}k`} />
            <Tooltip
              formatter={(val: any) => [`$${Number(val).toLocaleString()}`, '']}
              contentStyle={{
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
                borderRadius: '8px',
                color: isDark ? '#FFF' : '#0F172A',
                boxShadow: '0 8px 20px rgba(0,0,0,0.12)'
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
            <Area type="monotone" dataKey="savings" name="Calculated Cost Savings ($)" stroke="#2563EB" strokeWidth={3} fillOpacity={1} fill="url(#colorSavings)" />
            <Area type="monotone" dataKey="predictiveCost" name="Predictive Maintenance Cost ($)" stroke="#0EA5E9" strokeWidth={2} fillOpacity={0.2} fill="#0EA5E9" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const RadarAccuracyChart: React.FC = () => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 min-w-0">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-300">
        AI Model Precision Matrix Across Subsystems (%)
      </h3>
      <div className="h-64 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="48%" outerRadius="62%" data={RADAR_ACCURACY_DATA}>
            <PolarGrid stroke={isDark ? '#1E293B' : '#CBD5E1'} />
            <PolarAngleAxis dataKey="subject" stroke={isDark ? '#94A3B8' : '#475569'} fontSize={9} />
            <PolarRadiusAxis angle={30} domain={[80, 100]} stroke={isDark ? '#475569' : '#94A3B8'} fontSize={9} />
            <Radar name="AeroPredict Model Accuracy (%)" dataKey="score" stroke="#10B981" fill="#10B981" fillOpacity={0.4} />
            <Radar name="Industry Standard Benchmark" dataKey="benchmark" stroke="#64748B" fill="#64748B" fillOpacity={0.1} />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
                borderRadius: '8px',
                color: isDark ? '#FFF' : '#0F172A',
                boxShadow: '0 8px 20px rgba(0,0,0,0.12)'
              }}
            />
            <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
