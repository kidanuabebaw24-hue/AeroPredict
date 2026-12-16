import React from 'react';
import { useFleetStore } from '../store/useFleetStore';
import { 
  MonthlyFailuresChart, 
  ComponentFailureDistributionChart, 
  MaintenanceCostSavingsChart, 
  RadarAccuracyChart 
} from '../components/charts/AnalyticsCharts';
import { MetricCard } from '../components/ui/MetricCard';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  ShieldCheck, 
  Target, 
  Zap 
} from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const { metrics, reliabilityAnalytics, maintenanceTasks } = useFleetStore();
  const totalWoCost = reliabilityAnalytics?.totalEstimatedCost ?? maintenanceTasks.reduce((s, t) => s + t.estimatedCost, 0);
  const completedWos = reliabilityAnalytics?.workOrders?.completed ?? maintenanceTasks.filter((t) => t.status === 'Completed').length;
  const totalWos = reliabilityAnalytics?.workOrders?.total ?? maintenanceTasks.length;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500 shrink-0" />
            <span>Executive Business Intelligence & Reliability Analytics</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Deep statistical breakdown of AI model accuracy, component failure curves, and operational cost savings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono bg-blue-500/10 px-3.5 py-2 rounded-xl border border-blue-500/20 text-blue-600 dark:text-blue-400 self-start sm:self-auto shrink-0">
          <Zap className="w-4 h-4 shrink-0" />
          <span>WORK ORDERS: <strong>{totalWos} ({completedWos} Completed)</strong> • EST COST: <strong>${totalWoCost.toLocaleString()}</strong></span>
        </div>
      </div>

      {/* Top BI Key Performance Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <MetricCard
          title="Fleet Availability"
          value={`${metrics.fleetAvailabilityPercent}%`}
          icon={ShieldCheck}
          trend={+1.4}
          sparklineData={[92, 93, 93, 94, 94, 94.6, 94.6]}
          accentColor="emerald"
          subtitle="Target: 95.0%"
        />
        <MetricCard
          title="Prediction Accuracy"
          value={`${metrics.predictionAccuracyPercent}%`}
          icon={Target}
          trend={+0.8}
          sparklineData={[96, 97, 97, 98, 98, 98.4, 98.4]}
          accentColor="blue"
          subtitle="Ensemble neural model"
        />
        <MetricCard
          title="Average Fleet Health"
          value={`${metrics.overallHealthScore}%`}
          icon={TrendingUp}
          trend={+3.2}
          sparklineData={[82, 83, 84, 85, 86, 87, 87]}
          accentColor="amber"
          subtitle="50 Aircraft index"
        />
        <MetricCard
          title="Cost Avoidance YTD"
          value="$2.64M"
          icon={DollarSign}
          trend={+12.5}
          sparklineData={[1.2, 1.5, 1.8, 2.1, 2.4, 2.64, 2.64]}
          accentColor="emerald"
          subtitle="Unscheduled avoidances"
        />
      </div>

      {/* 2x2 Grid of BI Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <MonthlyFailuresChart />
        <ComponentFailureDistributionChart />
        <MaintenanceCostSavingsChart />
        <RadarAccuracyChart />
      </div>
    </div>
  );
};
