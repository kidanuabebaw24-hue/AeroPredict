import React, { useState } from 'react';
import { useFleetStore } from '../store/useFleetStore';
import { Badge } from '../components/ui/Badge';
import { AircraftModel, AirlineName, RiskLevel } from '../types/fleet';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Filter, 
  Grid, 
  List, 
  Plane, 
  Clock, 
  Wrench, 
  MapPin,
  ArrowUpDown
} from 'lucide-react';

export const FleetPage: React.FC = () => {
  const navigate = useNavigate();
  const { 
    fleet, 
    maintenanceTasks,
    searchQuery, 
    setSearchQuery, 
    setSelectedAircraftId,
    selectedModelFilter,
    setFilterModel,
    selectedRiskFilter,
    setFilterRisk
  } = useFleetStore();

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedAirline, setSelectedAirline] = useState<string>('ALL');

  // Filter 50 aircraft
  const filteredFleet = fleet.filter((a) => {
    const matchesSearch =
      searchQuery === '' ||
      a.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.tailNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.airline.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesModel = selectedModelFilter === 'ALL' || a.model === selectedModelFilter;
    const matchesRisk = selectedRiskFilter === 'ALL' || a.riskLevel === selectedRiskFilter;
    const matchesAirline = selectedAirline === 'ALL' || a.airline === selectedAirline;

    return matchesSearch && matchesModel && matchesRisk && matchesAirline;
  });

  const handleAircraftClick = (id: string) => {
    setSelectedAircraftId(id);
    navigate('/aircraft');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <Plane className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500 shrink-0" />
            <span>Commercial Aircraft Fleet Directory</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Monitoring 50 commercial airliners across global carrier routes and maintenance hangars.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200 dark:border-slate-800 self-start md:self-auto w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'grid'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>Grid View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'table'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <List className="w-4 h-4" />
            <span>Table View</span>
          </button>
        </div>
      </div>

      {/* Filter Control Bar */}
      <div className="glass-panel rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0 w-full">
          {/* Search Box */}
          <div className="relative w-full md:flex-1 md:min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Search ID, Tail #, Airline..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 font-medium"
            />
          </div>

          {/* Model Filter */}
          <select
            aria-label="Filter by aircraft model"
            value={selectedModelFilter}
            onChange={(e) => setFilterModel(e.target.value as any)}
            className="w-full sm:w-auto min-w-0 px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-medium cursor-pointer"
          >
            <option value="ALL">All Aircraft Models</option>
            <option value="B737-800">Boeing 737-800</option>
            <option value="A320neo">Airbus A320neo</option>
            <option value="B787-8">Boeing 787-8 Dreamliner</option>
            <option value="A350">Airbus A350</option>
            <option value="Dash-8 Q400">Dash-8 Q400</option>
          </select>

          {/* Risk Filter */}
          <select
            aria-label="Filter by risk status"
            value={selectedRiskFilter}
            onChange={(e) => setFilterRisk(e.target.value as any)}
            className="w-full sm:w-auto min-w-0 px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-medium cursor-pointer"
          >
            <option value="ALL">All Risk Statuses</option>
            <option value="Healthy">Healthy Only</option>
            <option value="Warning">Warning Only</option>
            <option value="Critical">Critical Only</option>
          </select>
        </div>

        <div className="text-xs font-mono text-slate-600 dark:text-slate-400">
          Showing <span className="text-slate-900 dark:text-white font-bold">{filteredFleet.length}</span> of {fleet.length} Aircraft
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredFleet.map((aircraft) => {
            const acOpenWos = maintenanceTasks.filter(
              (t) => t.aircraftId === aircraft.id && t.status !== 'Completed'
            );
            return (
            <div
              key={aircraft.id}
              onClick={() => handleAircraftClick(aircraft.id)}
              className="glass-panel glass-panel-hover rounded-2xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4 cursor-pointer relative overflow-hidden group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors flex items-center space-x-2">
                    <span>{aircraft.tailNumber}</span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-normal">({aircraft.id})</span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{aircraft.model}</div>
                  <div className="text-xs text-slate-800 dark:text-slate-300 font-semibold">{aircraft.airline}</div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <Badge level={aircraft.riskLevel} size="sm" />
                  {aircraft.aircraftStatus && aircraft.aircraftStatus !== 'ACTIVE' && (
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                      {aircraft.aircraftStatus}
                    </span>
                  )}
                </div>
              </div>

              {acOpenWos.length > 0 && (
                <div className="px-2.5 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] font-mono text-blue-700 dark:text-blue-300 flex items-center justify-between gap-2">
                  <span className="font-bold flex items-center space-x-1">
                    <Wrench className="w-3 h-3 shrink-0" />
                    <span>{acOpenWos.length} Open WO</span>
                  </span>
                  <span className="truncate text-[10px]">{acOpenWos[0].component}</span>
                </div>
              )}

              {/* Progress Health Score Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-500 dark:text-slate-400">Health Index</span>
                  <span className={`font-bold ${
                    aircraft.healthScore < 60 ? 'text-red-600 dark:text-red-400' : aircraft.healthScore < 80 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {aircraft.healthScore}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-200 dark:border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      aircraft.healthScore < 60
                        ? 'bg-red-500'
                        : aircraft.healthScore < 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${aircraft.healthScore}%` }}
                  />
                </div>
              </div>

              {/* Specs Details Footer */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                <div>
                  <span className="block text-[9px] uppercase text-slate-500">Remaining RUL</span>
                  <span className="text-slate-900 dark:text-white font-bold">{aircraft.remainingFlightHours} hrs</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-slate-500">Last Service</span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{aircraft.lastMaintenance}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-slate-500">Location</span>
                  <span className="text-blue-600 dark:text-blue-400 font-bold">{aircraft.currentLocation.airport}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-slate-500">Total Hours</span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{aircraft.totalFlightHours.toLocaleString()} h</span>
                </div>
              </div>
            </div>
          );
          })}
        </div>
      ) : (
        /* Table View (Mobile structured rows + Desktop full table) */
        <>
          <div className="md:hidden space-y-3">
            {filteredFleet.map((aircraft) => (
              <div
                key={aircraft.id}
                onClick={() => handleAircraftClick(aircraft.id)}
                className="glass-panel rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white font-mono truncate">
                      {aircraft.tailNumber} <span className="text-slate-500 dark:text-slate-400 font-normal">({aircraft.id})</span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 truncate">{aircraft.model} • {aircraft.airline}</div>
                  </div>
                  <Badge level={aircraft.riskLevel} size="sm" />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono pt-2 border-t border-slate-200 dark:border-slate-800/80">
                  <div>
                    <span className="block text-[9px] uppercase text-slate-500">Health</span>
                    <span className={`font-bold ${aircraft.healthScore < 60 ? 'text-red-600 dark:text-red-400' : aircraft.healthScore < 80 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {aircraft.healthScore}%
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase text-slate-500">RUL</span>
                    <span className="text-slate-900 dark:text-slate-200 font-bold">{aircraft.remainingFlightHours}h</span>
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase text-slate-500">Hub</span>
                    <span className="text-blue-600 dark:text-blue-400 font-bold">{aircraft.currentLocation.airport}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800/60 text-xs">
                  <span className="font-mono text-slate-500">Service: {aircraft.lastMaintenance}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAircraftClick(aircraft.id);
                    }}
                    className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-600 text-blue-600 hover:text-white dark:text-blue-400 rounded-lg text-xs font-semibold transition-all border border-blue-500/30"
                  >
                    Inspect →
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block glass-panel rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead className="bg-slate-100 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono text-[11px]">
                  <tr>
                    <th className="p-4">Tail Number & ID</th>
                    <th className="p-4">Aircraft Model</th>
                    <th className="p-4">Airline Operator</th>
                    <th className="p-4">Health Score</th>
                    <th className="p-4">Risk Level</th>
                    <th className="p-4">MRO Work Orders</th>
                    <th className="p-4">RUL (Hours)</th>
                    <th className="p-4">Last Maintenance</th>
                    <th className="p-4">Location</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {filteredFleet.map((aircraft) => {
                    const acOpenWos = maintenanceTasks.filter(
                      (t) => t.aircraftId === aircraft.id && t.status !== 'Completed'
                    );
                    return (
                    <tr
                      key={aircraft.id}
                      onClick={() => handleAircraftClick(aircraft.id)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900/70 cursor-pointer transition-colors"
                    >
                      <td className="p-4 font-bold text-slate-900 dark:text-white font-mono">
                        {aircraft.tailNumber} <span className="text-slate-500 dark:text-slate-400 font-normal">({aircraft.id})</span>
                      </td>
                      <td className="p-4 text-slate-800 dark:text-slate-300 font-medium">{aircraft.model}</td>
                      <td className="p-4 text-slate-700 dark:text-slate-300">{aircraft.airline}</td>
                      <td className="p-4 font-mono font-bold">
                        <span className={aircraft.healthScore < 60 ? 'text-red-600 dark:text-red-400' : aircraft.healthScore < 80 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {aircraft.healthScore}%
                        </span>
                      </td>
                      <td className="p-4">
                        <Badge level={aircraft.riskLevel} size="sm" />
                      </td>
                      <td className="p-4 font-mono">
                        {acOpenWos.length > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-[11px] font-bold">
                            {acOpenWos.length} Open ({acOpenWos[0].component})
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">No Open WOs</span>
                        )}
                      </td>
                      <td className="p-4 font-mono text-slate-900 dark:text-slate-200 font-bold">{aircraft.remainingFlightHours} hrs</td>
                      <td className="p-4 font-mono text-slate-600 dark:text-slate-400">{aircraft.lastMaintenance}</td>
                      <td className="p-4 text-blue-600 dark:text-blue-400 font-mono font-bold">{aircraft.currentLocation.airport}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAircraftClick(aircraft.id);
                          }}
                          className="px-3 py-1 bg-blue-500/10 hover:bg-blue-600 text-blue-600 hover:text-white dark:text-blue-400 rounded-lg text-xs font-semibold transition-all border border-blue-500/30"
                        >
                          Inspect →
                        </button>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
