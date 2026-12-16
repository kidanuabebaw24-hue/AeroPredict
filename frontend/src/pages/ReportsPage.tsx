import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  FileText, 
  Download, 
  CheckCircle2, 
  ShieldCheck, 
  Clock, 
  Calendar,
  Layers,
  FileCheck
} from 'lucide-react';
import { useFleetStore } from '../store/useFleetStore';

interface ReportTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  lastGenerated: string;
  fileSize: string;
  icon: any;
}

const REPORTS: ReportTemplate[] = [
  {
    id: 'REP-01',
    title: 'Commercial Fleet Reliability & Health Audit Report',
    category: 'Reliability Engineering',
    description: 'Comprehensive 30-day assessment of overall fleet health scores, MTBF, and remaining useful life (RUL) distributions.',
    lastGenerated: '2026-07-23 08:00 UTC',
    fileSize: '4.2 MB',
    icon: ShieldCheck
  },
  {
    id: 'REP-02',
    title: 'Monthly Predictive Maintenance Expense & ROI Analysis',
    category: 'Financial Operations',
    description: 'Financial analysis comparing scheduled predictive maintenance costs against unscheduled grounding event avoidances.',
    lastGenerated: '2026-07-22 18:30 UTC',
    fileSize: '2.8 MB',
    icon: FileSpreadsheet
  },
  {
    id: 'REP-03',
    title: 'High-Frequency Sensor Anomaly & Calibration Audit',
    category: 'Avionics Telemetry',
    description: 'Detailed log of transducer drift, thermal variance spikes, and sensor recalibration schedules across 5,000 sensors.',
    lastGenerated: '2026-07-23 12:15 UTC',
    fileSize: '8.6 MB',
    icon: Layers
  },
  {
    id: 'REP-04',
    title: 'FAA / EASA Regulatory Airworthiness Compliance Summary',
    category: 'Compliance & Safety',
    description: 'Official safety compliance documentation verifying airframe and engine borescope inspection protocol adherence.',
    lastGenerated: '2026-07-20 10:00 UTC',
    fileSize: '1.9 MB',
    icon: FileCheck
  }
];

export const ReportsPage: React.FC = () => {
  const { fleet, predictions, maintenanceTasks, auditLogs } = useFleetStore();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const downloadFile = (id: string, format: 'PDF' | 'Excel' | 'CSV') => {
    setDownloadingId(`${id}-${format}`);

    setTimeout(() => {
      let content = '';
      let mimeType = 'text/plain';
      let extension = 'txt';

      if (format === 'CSV') {
        mimeType = 'text/csv';
        extension = 'csv';
        content =
          'RecordType,CodeOrTail,ModelOrSubsystem,PriorityOrAirline,StatusOrHealth,Extra\n' +
          fleet.map(a => `AIRCRAFT,${a.tailNumber},${a.model},${a.airline},${a.healthScore}%,RUL_${a.remainingFlightHours}h`).join('\n') +
          '\n' +
          maintenanceTasks.map(w => `WORK_ORDER,${w.taskCode},${w.component},${w.priority},${w.status},${w.tailNumber}`).join('\n');
      } else if (format === 'Excel') {
        mimeType = 'application/vnd.ms-excel';
        extension = 'csv';
        content = `AeroPredict AI Enterprise Report Export [${id}]\nGenerated: ${new Date().toISOString()}\n\n` +
          'Aircraft ID,Tail Number,Model,Airline,Health Score,Risk Level,Remaining Flight Hours\n' +
          fleet.map(a => `${a.id},${a.tailNumber},${a.model},${a.airline},${a.healthScore},${a.riskLevel},${a.remainingFlightHours}`).join('\n');
      } else {
        // PDF format summary text
        mimeType = 'text/plain';
        extension = 'pdf';
        content = `=== AEROPREDICT AI OFFICIAL REPORT SUMMARY ===\n` +
          `Report ID: ${id}\nDate Generated: ${new Date().toUTCString()}\n` +
          `Total Fleet: ${fleet.length} Units\n` +
          `Active Predictions: ${predictions.length}\n` +
          `Work Orders: ${maintenanceTasks.length}\n\n` +
          `CONFIDENTIAL - FOR INTERNAL AEROSPACE USE ONLY.`;
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `AeroPredict_${id}_${Date.now()}.${extension}`;
      link.click();

      setDownloadingId(null);
    }, 800);
  };

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500 shrink-0" />
            <span>Automated Enterprise Compliance & Reliability Reports</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            Generate and export airworthiness audits, ROI analytics, and telemetry logs in PDF, Excel, and CSV formats.
          </p>
        </div>
      </div>

      {/* Grid of Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {REPORTS.map((report) => {
          const Icon = report.icon;

          return (
            <div
              key={report.id}
              className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between min-w-0"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="p-2.5 sm:p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 text-blue-600 dark:text-blue-400 shrink-0">
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-mono text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 font-semibold">
                    {report.category}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                    {report.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-1 font-medium">
                    {report.description}
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800/80">
                <div className="flex flex-wrap justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span>Last Generated: <strong className="text-slate-800 dark:text-slate-200">{report.lastGenerated}</strong></span>
                  <span>Size: {report.fileSize}</span>
                </div>

                {/* Export Buttons */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1">
                  {(['PDF', 'Excel', 'CSV'] as const).map((fmt) => {
                    const isDownloading = downloadingId === `${report.id}-${fmt}`;

                    return (
                      <button
                        type="button"
                        key={fmt}
                        onClick={() => downloadFile(report.id, fmt)}
                        disabled={isDownloading}
                        className="flex-1 min-w-[85px] py-2 px-3 bg-slate-100 dark:bg-slate-900 hover:bg-blue-500/10 border border-slate-300 dark:border-slate-800 hover:border-blue-500/40 text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-white rounded-xl text-xs font-semibold font-mono flex items-center justify-center space-x-1.5 transition-all shadow-sm"
                      >
                        <Download className={`w-3.5 h-3.5 shrink-0 ${isDownloading ? 'animate-bounce text-blue-500' : ''}`} />
                        <span>{isDownloading ? 'Exporting...' : fmt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live MRO & Compliance Audit Trail (Synced from Backend) */}
      <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Real-Time MRO Work Order & Compliance Audit History</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Immutable ledger of subsystem work order creations, status transitions, and resolution verifications.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {auditLogs.length} Audit Events • {maintenanceTasks.length} Work Orders
          </span>
        </div>

        {auditLogs.length === 0 ? (
          <div className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
            No recent audit trail events recorded yet. Create or update a work order to log traceability events.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {auditLogs.slice(0, 15).map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-mono font-bold text-slate-900 dark:text-white">
                    {log.action} <span className="text-blue-600 dark:text-blue-400">[{log.resource}]</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
                    {log.details ? JSON.stringify(log.details) : log.resourceId || 'System Event'}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 shrink-0">
                  {new Date(log.createdAt).toISOString().replace('T', ' ').slice(0, 19)} UTC
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
