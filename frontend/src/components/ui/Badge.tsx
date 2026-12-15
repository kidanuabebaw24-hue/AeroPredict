import React from 'react';
import { RiskLevel } from '../../types/fleet';
import { ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';

interface BadgeProps {
  level: RiskLevel | 'Healthy' | 'Warning' | 'Critical' | 'Normal' | 'Degraded' | 'Critical Failure Risk' | string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({ level, size = 'md', showIcon = true }) => {
  let bg = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 glow-healthy';
  let Icon = ShieldCheck;
  let label = level;

  if (level === 'Warning' || level === 'Degraded') {
    bg = 'bg-amber-500/10 text-amber-400 border-amber-500/30 glow-warning';
    Icon = AlertTriangle;
  } else if (level === 'Critical' || level === 'Critical Failure Risk') {
    bg = 'bg-red-500/10 text-red-400 border-red-500/30 glow-critical';
    Icon = AlertOctagon;
  }

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs font-semibold gap-1',
    md: 'px-2.5 py-1 text-xs font-semibold gap-1.5',
    lg: 'px-3.5 py-1.5 text-sm font-bold gap-2'
  }[size];

  return (
    <span className={`inline-flex items-center rounded-full border ${bg} ${sizeClasses} backdrop-blur-sm transition-all duration-200`}>
      {showIcon && <Icon className={size === 'sm' ? 'w-3 h-3' : size === 'md' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />}
      <span>{label}</span>
    </span>
  );
};
