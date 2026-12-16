import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { Sparkline } from '../charts/Sparkline';

interface MetricCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  trend: number; // e.g. +4.2 or -1.5
  sparklineData: number[];
  accentColor?: 'blue' | 'emerald' | 'amber' | 'red';
  unit?: string;
  subtitle?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon: Icon,
  trend,
  sparklineData,
  accentColor = 'blue',
  unit = '',
  subtitle
}) => {
  const colorMap = {
    blue: {
      border: 'border-slate-200 dark:border-blue-500/20 hover:border-blue-500/50',
      iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20',
      spark: '#2563EB'
    },
    emerald: {
      border: 'border-slate-200 dark:border-emerald-500/20 hover:border-emerald-500/50',
      iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
      spark: '#10B981'
    },
    amber: {
      border: 'border-slate-200 dark:border-amber-500/20 hover:border-amber-500/50',
      iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
      spark: '#F59E0B'
    },
    red: {
      border: 'border-slate-200 dark:border-red-500/20 hover:border-red-500/50',
      iconBg: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20',
      spark: '#EF4444'
    }
  };

  const style = colorMap[accentColor];
  const isPositive = trend >= 0;

  return (
    <motion.div
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className={`glass-panel glass-panel-hover rounded-2xl p-4 sm:p-5 border ${style.border} transition-all duration-300 relative overflow-hidden group min-w-0`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-snug">
          {title}
        </span>
        <div className={`p-2 sm:p-2.5 rounded-xl shrink-0 ${style.iconBg} transition-transform duration-300 group-hover:scale-110`}>
          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline space-x-1">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-mono-telemetry"
            >
              {value}
            </motion.span>
            {unit && <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">{unit}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span
              className={`inline-flex items-center text-xs font-bold px-1.5 py-0.5 rounded-md ${
                isPositive
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'bg-red-500/10 text-red-700 dark:text-red-400'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="w-3 h-3 mr-1" />
              ) : (
                <TrendingDown className="w-3 h-3 mr-1" />
              )}
              {isPositive ? `+${trend}%` : `${trend}%`}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">vs last 30d</span>
          </div>
        </div>

        <div className="flex flex-col items-end shrink-0">
          <Sparkline data={sparklineData} color={style.spark} />
          {subtitle && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono text-right">{subtitle}</span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
