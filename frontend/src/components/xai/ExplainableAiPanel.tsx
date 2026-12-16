import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AiPrediction } from '../../types/fleet';
import { useFleetStore } from '../../store/useFleetStore';
import { motion } from 'framer-motion';
import { Brain, ShieldCheck, Wrench, RefreshCw, CheckCircle2, Zap } from 'lucide-react';
import { Badge } from '../ui/Badge';

interface ExplainableAiPanelProps {
  prediction?: AiPrediction;
}

export const ExplainableAiPanel: React.FC<ExplainableAiPanelProps> = ({ prediction }) => {
  const navigate = useNavigate();
  const {
    maintenanceTasks,
    setPendingWorkOrderDraft,
    runAircraftPrediction,
    updatePredictionMaintenanceStatus,
  } = useFleetStore();
  const [isRerunning, setIsRerunning] = useState(false);

  if (!prediction) {
    return (
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center min-h-[300px]">
        <Brain className="w-12 h-12 text-slate-400 dark:text-slate-600 mb-3 animate-pulse" />
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Select a Prediction Record</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Click any AI anomaly prediction card to inspect deep neural feature weight attributions.
        </p>
      </div>
    );
  }

  const {
    id,
    aircraftId,
    tailNumber,
    model,
    component,
    componentId,
    failureProbability,
    remainingUsefulLife,
    confidenceScore,
    predictedFailureDate,
    recommendedAction,
    riskLevel,
    explainableFeatures,
    anomalyScore,
    maintenanceStatus,
    workOrderId,
    workOrderCode,
    workOrderStatus,
  } = prediction;

  const linkedTask =
    maintenanceTasks.find((t) => (workOrderId && t.id === workOrderId) || t.predictionId === id) ||
    maintenanceTasks.find(
      (t) => t.aircraftId === aircraftId && t.component.toLowerCase() === component.toLowerCase()
    );

  const effectiveWoCode = workOrderCode || linkedTask?.taskCode;
  const effectiveWoStatus = workOrderStatus || linkedTask?.status;
  const effectiveWorkflowStatus =
    maintenanceStatus && maintenanceStatus !== 'NO_ACTION'
      ? maintenanceStatus
      : effectiveWoCode
      ? effectiveWoStatus === 'In Progress'
        ? 'MAINTENANCE_IN_PROGRESS'
        : effectiveWoStatus === 'Completed'
        ? 'INSPECTION_COMPLETED'
        : 'WORK_ORDER_CREATED'
      : 'NO_ACTION';

  const handleCreateWorkOrderFromPrediction = () => {
    setPendingWorkOrderDraft({
      aircraftId,
      component,
      componentId,
      predictionId: id,
      description: `${component} predictive maintenance: ${recommendedAction}`,
      recommendedAction,
      priority: riskLevel === 'Critical' ? 'Critical' : riskLevel === 'Warning' ? 'High' : 'Medium',
      maintenanceType: 'PREDICTIVE',
    });
    navigate('/maintenance');
  };

  const handleRerunAssessment = async () => {
    setIsRerunning(true);
    try {
      await runAircraftPrediction(aircraftId);
    } finally {
      setIsRerunning(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-5 sm:space-y-6 relative overflow-hidden min-w-0"
    >
      {/* Background Subtle Gradient */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full filter blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 sm:pb-5">
        <div className="space-y-1 min-w-0">
          <div className="flex items-start sm:items-center space-x-2.5">
            <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-600 dark:text-blue-400 shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
                Why did the AI make this prediction?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Explainable AI (XAI) feature attribution model • SHAP value variance decomposition
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:justify-end shrink-0">
          <Badge level={riskLevel} size="md" />
          <div className="text-left sm:text-right font-mono text-xs text-slate-500 dark:text-slate-400 break-words">
            <div>TARGET: <span className="text-slate-900 dark:text-white font-bold">{tailNumber} ({model})</span></div>
            <div>COMPONENT: <span className="text-blue-600 dark:text-blue-400 font-bold">{component}</span></div>
          </div>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 min-[375px]:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-wider block font-semibold">
            Failure Probability
          </span>
          <div className="flex items-baseline space-x-1 mt-1">
            <span className="text-xl sm:text-2xl font-black text-red-600 dark:text-red-400 font-mono-telemetry">
              {failureProbability}%
            </span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-red-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${failureProbability}%` }}
            />
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-wider block font-semibold">
            Remaining Useful Life (RUL)
          </span>
          <div className="flex items-baseline space-x-1 mt-1">
            <span className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 font-mono-telemetry">
              {remainingUsefulLife}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">hrs</span>
          </div>
          <span className="text-[10px] text-slate-500 block mt-1 truncate">Est. Failure: {predictedFailureDate}</span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-wider block font-semibold">
            Model Confidence
          </span>
          <div className="flex items-baseline space-x-1 mt-1">
            <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono-telemetry">
              {confidenceScore}%
            </span>
          </div>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-500 font-medium block mt-1">Ensemble Neural Net</span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-wider block font-semibold">
            Anomaly Score
          </span>
          <div className="flex items-baseline space-x-1 mt-1">
            <span className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 font-mono-telemetry">
              {anomalyScore} / 100
            </span>
          </div>
          <span className="text-[10px] text-slate-500 block mt-1">Z-score Outlier Engine</span>
        </div>
      </div>

      {/* Feature Attribution Progress Bars */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300 flex items-center space-x-2">
            <Zap className="w-4 h-4 text-blue-500 shrink-0" />
            <span>Primary Feature Contributions (SHAP Values)</span>
          </h3>
          <span className="text-[11px] text-slate-500 font-mono">
            Total Feature Impact: 100%
          </span>
        </div>

        <div className="space-y-3">
          {explainableFeatures.map((feat, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-white break-words">{feat.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-semibold shrink-0">
                    Impact: {feat.impactValue}
                  </span>
                </div>
                <span className="text-xs font-bold font-mono text-amber-600 dark:text-amber-400 shrink-0">
                  {feat.weightPercentage}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden mb-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${feat.weightPercentage}%` }}
                  transition={{ duration: 0.8, delay: idx * 0.1 }}
                  className={`h-full rounded-full ${
                    idx === 0
                      ? 'bg-gradient-to-r from-red-500 to-amber-500'
                      : idx === 1
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                      : 'bg-gradient-to-r from-blue-500 to-sky-400'
                  }`}
                />
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">{feat.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Action Card */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-500/30 flex items-start space-x-3">
        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-600 dark:text-blue-400 mt-0.5 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-1 min-w-0">
          <span className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider block">
            AI Recommended Action
          </span>
          <p className="text-xs text-slate-800 dark:text-slate-200 font-medium leading-relaxed break-words">
            {recommendedAction}
          </p>
        </div>
      </div>

      {/* Maintenance Workflow Linkage (preserves historical prediction riskScore/RUL) */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Wrench className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Maintenance Workflow Status
            </span>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              effectiveWorkflowStatus === 'RESOLVED' || effectiveWorkflowStatus === 'CLOSED'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : effectiveWorkflowStatus === 'INSPECTION_COMPLETED'
                ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30'
                : effectiveWorkflowStatus === 'MAINTENANCE_IN_PROGRESS'
                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'
                : effectiveWorkflowStatus === 'WORK_ORDER_CREATED'
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
            }`}
          >
            {effectiveWorkflowStatus}
          </span>
        </div>

        {effectiveWoCode ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="space-y-0.5 min-w-0">
              <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                Work Order Created: {effectiveWoCode}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                Subsystem: <strong className="text-slate-900 dark:text-white">{linkedTask?.component || component}</strong>
                {effectiveWoStatus ? ` • Status: ${effectiveWoStatus}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/maintenance')}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-lg text-[11px] font-semibold shrink-0"
            >
              Open Work Order →
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              No active MRO work order linked to this prediction yet.
            </span>
            <button
              type="button"
              onClick={handleCreateWorkOrderFromPrediction}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow shrink-0"
            >
              Create Work Order ({component}) →
            </button>
          </div>
        )}

        {(effectiveWorkflowStatus === 'INSPECTION_COMPLETED' || effectiveWoStatus === 'Completed') && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={isRerunning}
              onClick={handleRerunAssessment}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white rounded-xl text-[11px] font-semibold inline-flex items-center space-x-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRerunning ? 'animate-spin' : ''}`} />
              <span>{isRerunning ? 'Running Inference...' : 'Re-run AI Assessment'}</span>
            </button>

            {effectiveWorkflowStatus !== 'RESOLVED' && (
              <button
                type="button"
                onClick={() => updatePredictionMaintenanceStatus(id, 'RESOLVED')}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-semibold inline-flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Resolved</span>
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};
