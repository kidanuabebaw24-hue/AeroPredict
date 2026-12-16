import React, { useState } from 'react';
import { useFleetStore } from '../store/useFleetStore';
import { MaintenanceTask, SubsystemName } from '../types/fleet';
import { 
  Wrench, 
  Plus, 
  Calendar, 
  User, 
  DollarSign, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  X,
  Search,
  Filter,
  ShieldCheck,
  Cpu,
  Layers,
  Maximize2
} from 'lucide-react';

export const MaintenancePage: React.FC = () => {
  const { maintenanceTasks, addMaintenanceTask, fleet } = useFleetStore();

  const [activeTab, setActiveTab] = useState<'All' | 'Upcoming' | 'In Progress' | 'Completed'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeHangarImage, setActiveHangarImage] = useState<0 | 1>(0);

  // New task form state
  const [newAircraftId, setNewAircraftId] = useState(fleet[0]?.id || '');
  const [newComponent, setNewComponent] = useState<SubsystemName>('Engine');
  const [newDesc, setNewDesc] = useState('');
  const [newTech, setNewTech] = useState('Dr. Abera Bekele (Chief Avionics Lead)');
  const [newCost, setNewCost] = useState(14500);
  const [newPriority, setNewPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('High');

  const filteredTasks = maintenanceTasks.filter((t) => {
    const matchesTab = activeTab === 'All' || t.status === activeTab;
    const matchesSearch =
      searchTerm === '' ||
      t.taskCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.tailNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.taskDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.technician.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const aircraft = fleet.find((a) => a.id === newAircraftId) || fleet[0];

    addMaintenanceTask({
      aircraftId: aircraft.id,
      tailNumber: aircraft.tailNumber,
      model: aircraft.model,
      airline: aircraft.airline,
      component: newComponent,
      taskDescription: newDesc || 'Scheduled borescope and transducer recalibration',
      technician: newTech,
      estimatedCost: Number(newCost),
      priority: newPriority,
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      status: 'Upcoming',
      hangarLocation: aircraft.assignedHangar || 'Addis Ababa MRO Hangar 1',
      estimatedDurationHours: 6
    });

    setIsModalOpen(false);
    setNewDesc('');
  };

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <Wrench className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500 shrink-0" />
            <span>Ethiopian MRO Heavy Maintenance & Work Order Queue</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            Addis Ababa Bole International Hub (ADD) • Industrial Airframe Overhaul & Engine Control.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all shadow-lg self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Work Order</span>
        </button>
      </div>

      {/* Industrial MRO Hangar Operations Hero Showcase (Using the 2 new hangar photos) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        {/* Hangar Photo 1: Airframe Nose Overhead Crane Lift */}
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 relative overflow-hidden group min-w-0">
          <div className="relative h-44 sm:h-56 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
            <img
              src="/mro-hangar-crane.jpg"
              alt="Ethiopian MRO Hangar 1 Airframe Crane Lift"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-white text-[11px] sm:text-xs font-mono font-bold">
              <span className="flex items-center space-x-2 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/20 max-w-full">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">Addis MRO Hangar 1 • Fuselage Crane Lift</span>
              </span>
              <span className="bg-emerald-500 text-white px-2 py-0.5 rounded text-[10px] shrink-0">ACTIVE OVERHAUL</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Primary Fuselage Structural Lift Bay (Hangar 1)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
              Heavy structural alignment, overhead crane assembly, and nose radome transducer overhaul facility.
            </p>
          </div>
        </div>

        {/* Hangar Photo 2: Full Airframe Scaffolding Rig */}
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 relative overflow-hidden group min-w-0">
          <div className="relative h-44 sm:h-56 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
            <img
              src="/mro-heavy-assembly.jpg"
              alt="Ethiopian MRO Heavy Airframe Scaffolding Rig"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-white text-[11px] sm:text-xs font-mono font-bold">
              <span className="flex items-center space-x-2 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/20 max-w-full">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse shrink-0" />
                <span className="truncate">Addis MRO Bay 2 • Heavy Scaffolding Rig</span>
              </span>
              <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-[10px] shrink-0">FULL C-CHECK</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Full Airframe Heavy Overhaul & Wing Mounting Rig (Bay 2)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
              Comprehensive D-Check airframe teardown, wing Spar integrity test, and GE90 engine pylons mounting.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className="glass-panel rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-800 w-full md:w-auto">
          {(['All', 'Upcoming', 'In Progress', 'Completed'] as const).map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 sm:flex-none px-3 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search work order #, tail #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-medium"
          />
        </div>
      </div>

      {/* Mobile Work Order Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className="glass-panel rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">{task.taskCode}</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                  {task.tailNumber} <span className="text-xs text-slate-500 font-normal">({task.model})</span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 font-medium">{task.component}</div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono shrink-0 ${
                  task.status === 'In Progress'
                    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                    : task.status === 'Completed'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                }`}
              >
                {task.status}
              </span>
            </div>

            <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
              {task.taskDescription}
            </p>

            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono pt-2 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <span className="text-[9px] uppercase text-slate-500 block">Priority</span>
                <span className="font-bold text-slate-900 dark:text-white">{task.priority}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase text-slate-500 block">Est. Cost</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">${task.estimatedCost.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase text-slate-500 block">Due Date</span>
                <span className="text-slate-700 dark:text-slate-300">{task.dueDate}</span>
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate pt-1">
              Lead: {task.technician}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Work Orders Table (>= md) */}
      <div className="hidden md:block glass-panel rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-100 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono text-[11px]">
              <tr>
                <th className="p-4">Work Order Code</th>
                <th className="p-4">Tail # & Model</th>
                <th className="p-4">Subsystem</th>
                <th className="p-4">Task Description</th>
                <th className="p-4">Lead Technician</th>
                <th className="p-4">Est. Cost ($)</th>
                <th className="p-4">Priority</th>
                <th className="p-4">Due Date</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {filteredTasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors">
                  <td className="p-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">{task.taskCode}</td>
                  <td className="p-4 font-mono">
                    <span className="text-slate-900 dark:text-white font-bold">{task.tailNumber}</span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-normal">{task.model}</span>
                  </td>
                  <td className="p-4 text-slate-800 dark:text-slate-300 font-medium">{task.component}</td>
                  <td className="p-4 text-slate-800 dark:text-slate-200 font-medium max-w-xs leading-snug">
                    {task.taskDescription}
                  </td>
                  <td className="p-4 text-slate-700 dark:text-slate-300 font-mono text-[11px]">{task.technician}</td>
                  <td className="p-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    ${task.estimatedCost.toLocaleString()}
                  </td>
                  <td className="p-4 font-mono">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        task.priority === 'Critical'
                          ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                          : task.priority === 'High'
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      {task.priority}
                    </span>
                  </td>
                  <td className="p-4 font-mono text-slate-700 dark:text-slate-300 font-medium">{task.dueDate}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono ${
                        task.status === 'In Progress'
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                          : task.status === 'Completed'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {task.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Creating New Work Order */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-4 sm:space-y-5 shadow-2xl relative text-slate-900 dark:text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold tracking-tight flex items-center space-x-2">
                <Wrench className="w-5 h-5 text-emerald-500" />
                <span>Create Ethiopian MRO Work Order</span>
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Target Aircraft</label>
                <select
                  value={newAircraftId}
                  onChange={(e) => setNewAircraftId(e.target.value)}
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                >
                  {fleet.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.tailNumber} ({a.model} — {a.airline})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Subsystem Category</label>
                <select
                  value={newComponent}
                  onChange={(e) => setNewComponent(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                >
                  <option value="Engine">Engine</option>
                  <option value="Hydraulic">Hydraulic</option>
                  <option value="Landing Gear">Landing Gear</option>
                  <option value="Electrical System">Electrical System</option>
                  <option value="Fuel System">Fuel System</option>
                  <option value="Avionics">Avionics</option>
                  <option value="Battery">Battery</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Task Description</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Specify inspection protocols, component replacement, or transducer calibration requirements..."
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl placeholder-slate-400 dark:placeholder-slate-500 font-medium focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Lead Technician</label>
                  <input
                    type="text"
                    value={newTech}
                    onChange={(e) => setNewTech(e.target.value)}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Est. Cost ($)</label>
                  <input
                    type="number"
                    value={newCost}
                    onChange={(e) => setNewCost(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Priority Level</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Critical">Critical Priority</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg"
                >
                  Save Work Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
