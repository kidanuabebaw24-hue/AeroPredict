import React from 'react';
import { motion } from 'framer-motion';

interface HealthGaugeProps {
  score: number; // 0 - 100
  size?: number; // default 220
  strokeWidth?: number; // default 16
  subtitle?: string;
}

export const HealthGauge: React.FC<HealthGaugeProps> = ({
  score,
  size = 220,
  strokeWidth = 16,
  subtitle = 'Overall Fleet Health'
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let strokeColor = '#10B981'; // Green
  let glowColor = 'rgba(16, 185, 129, 0.4)';
  let statusText = 'OPTIMAL HEALTH';

  if (score < 60) {
    strokeColor = '#EF4444'; // Red
    glowColor = 'rgba(239, 68, 68, 0.4)';
    statusText = 'CRITICAL DEGRADATION';
  } else if (score < 80) {
    strokeColor = '#F59E0B'; // Yellow
    glowColor = 'rgba(245, 158, 11, 0.4)';
    statusText = 'MODERATE RISK';
  }

  return (
    <div className="relative flex flex-col items-center justify-center p-2">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Background track circle */}
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className="stroke-slate-200 dark:stroke-slate-800 transition-colors"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Animated score stroke */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            strokeLinecap="round"
            fill="transparent"
            style={{
              filter: `drop-shadow(0 0 8px ${glowColor})`
            }}
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-mono uppercase tracking-widest text-slate-500 dark:text-slate-400 font-bold">
            FLEET INDEX
          </span>
          <motion.span
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-5xl font-black tracking-tight text-slate-900 dark:text-white font-mono-telemetry my-0.5"
          >
            {score}%
          </motion.span>
          <span
            className="text-[10px] font-bold tracking-wider px-2.5 py-0.5 rounded-full uppercase border"
            style={{ color: strokeColor, backgroundColor: `${strokeColor}15`, borderColor: `${strokeColor}30` }}
          >
            {statusText}
          </span>
        </div>
      </div>

      {subtitle && (
        <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-400 tracking-wide text-center">
          {subtitle}
        </p>
      )}
    </div>
  );
};
