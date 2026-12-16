import React, { useState, useMemo } from 'react';
import { useFleetStore } from '../store/useFleetStore';
import { SensorRecord, SubsystemName } from '../types/fleet';
import { Badge } from '../components/ui/Badge';
import { LiveSensorChart } from '../components/charts/LiveSensorChart';
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  Activity, 
  ChevronLeft, 
  ChevronRight, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Download
} from 'lucide-react';

// Isolate high-frequency timeSeriesData subscription so chart ticks never re-render the table or filter controls
const LiveSensorStream: React.FC = () => {
  const timeSeriesData = useFleetStore((s) => s.timeSeriesData);
  return <LiveSensorChart data={timeSeriesData} />;
};

export const SensorsPage: React.FC = () => {
  const sensors = useFleetStore((s) => s.sensors);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<keyof SensorRecord>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  // Filter & Sort logic for 5,000 sensor records
  const filteredSensors = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return sensors
      .filter((s) => {
        const matchesSearch =
          normalizedSearch === '' ||
          s.name.toLowerCase().includes(normalizedSearch) ||
          s.sensorId.toLowerCase().includes(normalizedSearch) ||
          s.tailNumber.toLowerCase().includes(normalizedSearch);

        const matchesCat = categoryFilter === 'ALL' || s.category === categoryFilter;
        const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;

        return matchesSearch && matchesCat && matchesStatus;
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];

        if (typeof valA === 'string') {
          valA = valA.toLowerCase();
          valB = (valB as string).toLowerCase();
        }

        if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
        if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
  }, [sensors, searchTerm, categoryFilter, statusFilter, sortField, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(filteredSensors.length / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSensors = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredSensors.slice(start, start + pageSize);
  }, [filteredSensors, safePage]);

  const hasActiveFilters = searchTerm.trim() !== '' || categoryFilter !== 'ALL' || statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const handleSort = (field: keyof SensorRecord) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500 shrink-0" />
            <span>High-Frequency Sensor Telemetry Explorer</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            Real-time transducer monitoring across 5,000 registered avionics & structural sensor streams.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const csv = 'SensorID,Name,Category,TailNumber,Value,Unit,Min,Max,Avg,Status\n' +
              filteredSensors.slice(0, 100).map(s => `${s.sensorId},"${s.name}",${s.category},${s.tailNumber},${s.currentValue},${s.unit},${s.min},${s.max},${s.avg},${s.status}`).join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `AeroPredict_Sensor_Telemetry_${Date.now()}.csv`;
            a.click();
          }}
          className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all shadow-lg shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export Telemetry CSV</span>
        </button>
      </div>

      {/* Live Interactive Charts */}
      <LiveSensorStream />

      {/* Sensor Data Table Header Controls */}
      <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0 w-full">
            {/* Search Input */}
            <div className="relative w-full md:flex-1 md:min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Search Sensor ID, Name, Tail #..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 font-medium"
              />
            </div>

            {/* Category Filter */}
            <select
              aria-label="Filter by sensor category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-auto min-w-0 px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer font-medium"
            >
              <option value="ALL">All Categories</option>
              <option value="Engine">Engine</option>
              <option value="Hydraulic">Hydraulic</option>
              <option value="Fuel System">Fuel System</option>
              <option value="Landing Gear">Landing Gear</option>
              <option value="Electrical System">Electrical System</option>
              <option value="Avionics">Avionics</option>
              <option value="Battery">Battery</option>
            </select>

            {/* Status Filter */}
            <select
              aria-label="Filter by sensor status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-auto min-w-0 px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="Healthy">Healthy</option>
              <option value="Warning">Warning</option>
              <option value="Critical">Critical</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-full sm:w-auto px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="text-xs font-mono text-slate-600 dark:text-slate-400">
            Records: <strong className="text-slate-900 dark:text-white">{filteredSensors.length}</strong> (Page {safePage} of {totalPages})
          </div>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden space-y-3">
          {paginatedSensors.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-xl">
              No sensor records match the current filters.
            </div>
          ) : (
            paginatedSensors.map((s) => {
              const TrendIcon = s.trend === 'up' ? TrendingUp : s.trend === 'down' ? TrendingDown : Minus;

              return (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-blue-600 dark:text-blue-400 font-bold">{s.sensorId}</div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white break-words">{s.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {s.category} • <span className="font-mono">{s.tailNumber}</span>
                      </div>
                    </div>
                    <Badge level={s.status} size="sm" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div>
                      <span className="text-[9px] uppercase text-slate-500 block">Current</span>
                      <span className="font-bold text-slate-900 dark:text-white">{s.currentValue} {s.unit}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-slate-500 block">Min / Max</span>
                      <span className="text-slate-600 dark:text-slate-400">{s.min}/{s.max}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-slate-500 block">Avg / Trend</span>
                      <span className="inline-flex items-center space-x-1 text-slate-700 dark:text-slate-300">
                        <span>{s.avg}</span>
                        <TrendIcon className={`w-3 h-3 ${s.trend === 'up' ? 'text-emerald-500' : s.trend === 'down' ? 'text-red-500' : ''}`} />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Data Table (>= md) */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-100 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono text-[11px]">
              <tr>
                <th className="p-3.5 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => handleSort('sensorId')}>
                  <div className="flex items-center space-x-1">
                    <span>Sensor ID</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3.5 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => handleSort('name')}>
                  <div className="flex items-center space-x-1">
                    <span>Sensor Name</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3.5 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => handleSort('category')}>
                  <div className="flex items-center space-x-1">
                    <span>Category</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3.5 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => handleSort('tailNumber')}>
                  <div className="flex items-center space-x-1">
                    <span>Tail #</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3.5 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => handleSort('currentValue')}>
                  <div className="flex items-center space-x-1">
                    <span>Current Value</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3.5">Min / Max</th>
                <th className="p-3.5">Average</th>
                <th className="p-3.5 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => handleSort('status')}>
                  <div className="flex items-center space-x-1">
                    <span>Status</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3.5">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {paginatedSensors.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No sensor records match the current filters.
                  </td>
                </tr>
              ) : (
                paginatedSensors.map((s) => {
                  const TrendIcon = s.trend === 'up' ? TrendingUp : s.trend === 'down' ? TrendingDown : Minus;

                  return (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors">
                      <td className="p-3.5 font-mono text-blue-600 dark:text-blue-400 font-bold">{s.sensorId}</td>
                      <td className="p-3.5 font-semibold text-slate-900 dark:text-white">{s.name}</td>
                      <td className="p-3.5 text-slate-700 dark:text-slate-300 font-medium">{s.category}</td>
                      <td className="p-3.5 font-mono text-slate-600 dark:text-slate-400">{s.tailNumber}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white text-sm">
                        {s.currentValue} <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">{s.unit}</span>
                      </td>
                      <td className="p-3.5 font-mono text-slate-600 dark:text-slate-400">
                        {s.min} / {s.max} {s.unit}
                      </td>
                      <td className="p-3.5 font-mono text-slate-800 dark:text-slate-300">{s.avg} {s.unit}</td>
                      <td className="p-3.5">
                        <Badge level={s.status} size="sm" />
                      </td>
                      <td className="p-3.5 font-mono">
                        <div className="flex items-center space-x-1 text-slate-600 dark:text-slate-400">
                          <TrendIcon className={`w-3.5 h-3.5 ${s.trend === 'up' ? 'text-emerald-500' : s.trend === 'down' ? 'text-red-500' : ''}`} />
                          <span className="capitalize">{s.trend}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <span className="text-xs text-slate-500 font-mono text-center sm:text-left">
            Showing {filteredSensors.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to {Math.min(safePage * pageSize, filteredSensors.length)} of {filteredSensors.length} entries
          </span>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-slate-800 dark:text-slate-300 font-bold px-2">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
