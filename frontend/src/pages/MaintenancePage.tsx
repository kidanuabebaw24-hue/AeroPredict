import React, { useEffect, useMemo, useState } from 'react';
import { useFleetStore } from '../store/useFleetStore';
import {
  MaintenanceTask,
  SUBSYSTEM_CATEGORY_OPTIONS,
  SubsystemName,
} from '../types/fleet';
import {
  Wrench,
  Plus,
  X,
  Search,
  Filter,
  ArrowUpDown,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Edit3,
  Clock,
} from 'lucide-react';

export const MaintenancePage: React.FC = () => {
  const {
    maintenanceTasks,
    addMaintenanceTask,
    updateMaintenanceTask,
    updateMaintenanceStatus,
    fleet,
    pendingWorkOrderDraft,
    setPendingWorkOrderDraft,
  } = useFleetStore();

  const [activeTab, setActiveTab] = useState<'All' | 'Upcoming' | 'In Progress' | 'Completed' | 'Deferred'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [subsystemFilter, setSubsystemFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'dueDate' | 'priority' | 'cost'>('newest');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<MaintenanceTask | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Create work order form state
  const [newAircraftId, setNewAircraftId] = useState(fleet[0]?.id || '');
  const [newComponent, setNewComponent] = useState<SubsystemName>('Engine');
  const [newComponentId, setNewComponentId] = useState<string | undefined>(undefined);
  const [newPredictionId, setNewPredictionId] = useState<string | undefined>(undefined);
  const [newAlertId, setNewAlertId] = useState<string | undefined>(undefined);
  const [newRecommendedAction, setNewRecommendedAction] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTech, setNewTech] = useState('Dr. Abera Bekele (Chief Avionics Lead)');
  const [newCost, setNewCost] = useState(14500);
  const [newPriority, setNewPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('High');
  const [newDueDate, setNewDueDate] = useState(new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]);
  const [newMaintenanceType, setNewMaintenanceType] = useState<'SCHEDULED' | 'UNSCHEDULED' | 'PREDICTIVE' | 'CORRECTIVE'>('SCHEDULED');

  // Edit/Detail modal state
  const [editComponent, setEditComponent] = useState<SubsystemName>('Engine');
  const [editDesc, setEditDesc] = useState('');
  const [editRecommendedAction, setEditRecommendedAction] = useState('');
  const [editTech, setEditTech] = useState('');
  const [editCost, setEditCost] = useState(0);
  const [editPriority, setEditPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('High');
  const [editStatus, setEditStatus] = useState<MaintenanceTask['status']>('Upcoming');
  const [editDueDate, setEditDueDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [confirmResolveAlert, setConfirmResolveAlert] = useState(false);

  // Pre-fill modal when navigated from AI Predictions or Flight Alerts
  useEffect(() => {
    if (!newAircraftId && fleet[0]?.id) {
      setNewAircraftId(fleet[0].id);
    }
  }, [fleet, newAircraftId]);

  useEffect(() => {
    if (pendingWorkOrderDraft) {
      setNewAircraftId(pendingWorkOrderDraft.aircraftId || fleet[0]?.id || '');
      setNewComponent(pendingWorkOrderDraft.component || 'Engine');
      setNewComponentId(pendingWorkOrderDraft.componentId);
      setNewPredictionId(pendingWorkOrderDraft.predictionId);
      setNewAlertId(pendingWorkOrderDraft.alertId);
      setNewDesc(pendingWorkOrderDraft.description || '');
      setNewRecommendedAction(pendingWorkOrderDraft.recommendedAction || '');
      setNewPriority(pendingWorkOrderDraft.priority || 'High');
      setNewMaintenanceType(pendingWorkOrderDraft.maintenanceType || 'PREDICTIVE');
      setIsModalOpen(true);
    }
  }, [pendingWorkOrderDraft, fleet]);

  // Keep selectedTask synced with store updates
  useEffect(() => {
    if (selectedTask) {
      const updated = maintenanceTasks.find((t) => t.id === selectedTask.id);
      if (updated) {
        setSelectedTask(updated);
      }
    }
  }, [maintenanceTasks, selectedTask?.id]);

  const openDetailModal = (task: MaintenanceTask) => {
    setSelectedTask(task);
    setEditComponent(task.component);
    setEditDesc(task.taskDescription);
    setEditRecommendedAction(task.recommendedAction || '');
    setEditTech(task.technician);
    setEditCost(task.estimatedCost);
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditDueDate(task.dueDate);
    setEditNotes(task.notes || '');
    setConfirmResolveAlert(false);
  };

  const resetCreateForm = () => {
    setNewComponent('Engine');
    setNewComponentId(undefined);
    setNewPredictionId(undefined);
    setNewAlertId(undefined);
    setNewRecommendedAction('');
    setNewDesc('');
    setNewPriority('High');
    setNewMaintenanceType('SCHEDULED');
    setPendingWorkOrderDraft(null);
  };

  const priorityRank: Record<string, number> = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  };

  const filteredTasks = useMemo(() => {
    const list = maintenanceTasks.filter((t) => {
      const matchesTab = activeTab === 'All' || t.status === activeTab;
      const matchesSubsystem =
        subsystemFilter === 'ALL' ||
        t.component.toLowerCase() === subsystemFilter.toLowerCase();
      const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        t.taskCode.toLowerCase().includes(q) ||
        t.tailNumber.toLowerCase().includes(q) ||
        t.component.toLowerCase().includes(q) ||
        t.taskDescription.toLowerCase().includes(q) ||
        t.technician.toLowerCase().includes(q);

      return matchesTab && matchesSubsystem && matchesPriority && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'dueDate') {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (sortBy === 'priority') {
        return (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
      }
      if (sortBy === 'cost') {
        return b.estimatedCost - a.estimatedCost;
      }
      return new Date(b.createdAt || b.dueDate).getTime() - new Date(a.createdAt || a.dueDate).getTime();
    });
  }, [maintenanceTasks, activeTab, subsystemFilter, priorityFilter, searchTerm, sortBy]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const aircraft = fleet.find((a) => a.id === newAircraftId) || fleet[0];
    if (!aircraft) return;

    setIsSaving(true);
    try {
      const matchedSub = aircraft.subsystems?.find(
        (s) => s.name.toLowerCase() === newComponent.toLowerCase()
      );
      const created = await addMaintenanceTask({
        aircraftId: aircraft.id,
        tailNumber: aircraft.tailNumber,
        model: aircraft.model,
        airline: aircraft.airline,
        component: newComponent,
        componentId: newComponentId || matchedSub?.id,
        predictionId: newPredictionId,
        alertId: newAlertId,
        taskDescription: newDesc || `${newComponent} inspection and corrective maintenance protocol`,
        recommendedAction: newRecommendedAction || undefined,
        technician: newTech,
        estimatedCost: Number(newCost),
        priority: newPriority,
        dueDate: newDueDate,
        status: 'Upcoming',
        hangarLocation: aircraft.assignedHangar || 'Addis Ababa MRO Hangar 1',
        estimatedDurationHours: 6,
        maintenanceType: newMaintenanceType,
      });

      if (created) {
        setFeedbackMsg(`Work Order ${created.taskCode} created for ${created.tailNumber} (${created.component})`);
        setTimeout(() => setFeedbackMsg(null), 5000);
      }
      setIsModalOpen(false);
      resetCreateForm();
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    setIsSaving(true);
    try {
      const updated = await updateMaintenanceTask(selectedTask.id, {
        component: editComponent,
        taskDescription: editDesc,
        recommendedAction: editRecommendedAction || undefined,
        technician: editTech,
        estimatedCost: Number(editCost),
        priority: editPriority,
        status: editStatus,
        dueDate: editDueDate,
        notes: editNotes,
        resolveAlert: editStatus === 'Completed' ? confirmResolveAlert : false,
      });
      if (updated) {
        setSelectedTask(updated);
        setFeedbackMsg(`Work Order ${updated.taskCode} updated (${updated.component} • ${updated.status})`);
        setTimeout(() => setFeedbackMsg(null), 4500);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatusChange = async (task: MaintenanceTask, nextStatus: MaintenanceTask['status']) => {
    const updated = await updateMaintenanceStatus(task.id, nextStatus);
    if (updated) {
      setFeedbackMsg(`Work Order ${updated.taskCode} moved to ${updated.status}`);
      setTimeout(() => setFeedbackMsg(null), 4000);
    }
  };

  const statusBadgeClass = (status: MaintenanceTask['status']) =>
    status === 'In Progress'
      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30'
      : status === 'Completed'
      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
      : status === 'Deferred'
      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700';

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
            Addis Ababa Bole International Hub (ADD) • Industrial Airframe Overhaul & Subsystem Control.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetCreateForm();
            setIsModalOpen(true);
          }}
          className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all shadow-lg self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Work Order</span>
        </button>
      </div>

      {feedbackMsg && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button type="button" onClick={() => setFeedbackMsg(null)} className="text-emerald-600 hover:opacity-80">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Industrial MRO Hangar Operations Hero Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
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

      {/* Tabs, Subsystem/Priority Filters & Search Bar */}
      <div className="glass-panel rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-800 w-full lg:w-auto">
            {(['All', 'Upcoming', 'In Progress', 'Completed', 'Deferred'] as const).map((tab) => (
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

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Search code, tail #, subsystem..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full lg:w-56 pl-9 pr-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>

            <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                aria-label="Filter by Subsystem"
                value={subsystemFilter}
                onChange={(e) => setSubsystemFilter(e.target.value)}
                className="bg-transparent text-slate-800 dark:text-slate-200 font-medium focus:outline-none w-full"
              >
                <option value="ALL">All Subsystems</option>
                {SUBSYSTEM_CATEGORY_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <select
                aria-label="Filter by Priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none"
              >
                <option value="ALL">All Priorities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  aria-label="Sort work orders"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent text-slate-800 dark:text-slate-200 font-medium focus:outline-none"
                >
                  <option value="newest">Newest</option>
                  <option value="dueDate">Due Date</option>
                  <option value="priority">Priority</option>
                  <option value="cost">Est. Cost</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredTasks.length === 0 && (
        <div className="glass-panel rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Wrench className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">No work orders match the active filters</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Adjust subsystem, priority, or status filters above, or create a new work order.
          </p>
        </div>
      )}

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
                <div className="text-xs font-bold text-blue-600 dark:text-blue-400 mt-0.5">{task.component}</div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono shrink-0 ${statusBadgeClass(task.status)}`}>
                {task.status}
              </span>
            </div>

            <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
              {task.taskDescription}
            </p>

            {(task.predictionId || task.alertId) && (
              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                {task.predictionId && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 inline-flex items-center space-x-1">
                    <Cpu className="w-3 h-3" />
                    <span>Linked Prediction</span>
                  </span>
                )}
                {task.alertId && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 inline-flex items-center space-x-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>Linked Alert</span>
                  </span>
                )}
              </div>
            )}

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

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
                Lead: {task.technician}
              </span>
              <button
                type="button"
                onClick={() => openDetailModal(task)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-[11px] font-semibold shrink-0 inline-flex items-center space-x-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Manage</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Work Orders Table (>= md) */}
      {filteredTasks.length > 0 && (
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
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors"
                  >
                    <td className="p-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      <button
                        type="button"
                        onClick={() => openDetailModal(task)}
                        className="hover:underline text-left"
                      >
                        {task.taskCode}
                      </button>
                      {(task.predictionId || task.alertId) && (
                        <div className="flex items-center gap-1 mt-1">
                          {task.predictionId && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[9px] font-bold">
                              AI-LINK
                            </span>
                          )}
                          {task.alertId && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[9px] font-bold">
                              ALERT
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-4 font-mono">
                      <span className="text-slate-900 dark:text-white font-bold">{task.tailNumber}</span>
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-normal">{task.model}</span>
                    </td>
                    <td className="p-4 font-semibold text-blue-700 dark:text-blue-300">{task.component}</td>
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
                      <select
                        aria-label={`Status for ${task.taskCode}`}
                        value={task.status}
                        onChange={(e) => handleQuickStatusChange(task, e.target.value as MaintenanceTask['status'])}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono focus:outline-none cursor-pointer ${statusBadgeClass(task.status)}`}
                      >
                        <option value="Upcoming">Upcoming</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Deferred">Deferred</option>
                      </select>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => openDetailModal(task)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center space-x-1 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  resetCreateForm();
                }}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(newPredictionId || newAlertId) && (
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs text-blue-700 dark:text-blue-300 space-y-1">
                <div className="font-bold flex items-center space-x-1.5">
                  <Cpu className="w-4 h-4 shrink-0" />
                  <span>
                    Linked Source: {newPredictionId ? 'AI Failure Prediction' : 'Active Flight Alert'}
                  </span>
                </div>
                <p className="text-[11px] opacity-90">
                  Creating this work order preserves historical prediction risk metrics and links the workflow status automatically.
                </p>
              </div>
            )}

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Subsystem Category</label>
                  <select
                    aria-label="Subsystem Category"
                    value={newComponent}
                    onChange={(e) => {
                      setNewComponent(e.target.value as SubsystemName);
                      setNewComponentId(undefined);
                    }}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                  >
                    {SUBSYSTEM_CATEGORY_OPTIONS.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Priority Level</label>
                  <select
                    aria-label="Priority Level"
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
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Scheduled Due Date</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-mono font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    resetCreateForm();
                  }}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-xs font-semibold shadow-lg"
                >
                  {isSaving ? 'Saving...' : 'Save Work Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Work Order Detail & Edit */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl relative text-slate-900 dark:text-white">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3 gap-3">
              <div>
                <div className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {selectedTask.taskCode} • {selectedTask.tailNumber} ({selectedTask.model})
                </div>
                <h2 className="text-base font-bold tracking-tight mt-0.5">
                  Work Order Details & Subsystem Assignment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px] font-mono bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div>
                <span className="text-slate-500 block text-[10px]">Hangar</span>
                <span className="font-bold">{selectedTask.hangarLocation}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Created</span>
                <span className="font-bold">
                  {selectedTask.createdAt ? selectedTask.createdAt.split('T')[0] : selectedTask.dueDate}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Completed</span>
                <span className="font-bold">{selectedTask.completedDate || 'Pending'}</span>
              </div>
            </div>

            {(selectedTask.predictionId || selectedTask.alertId) && (
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono space-y-1">
                {selectedTask.predictionId && (
                  <div className="text-purple-600 dark:text-purple-400">
                    Linked AI Prediction ID: {selectedTask.predictionId}
                  </div>
                )}
                {selectedTask.alertId && (
                  <div className="text-amber-600 dark:text-amber-400">
                    Linked Flight Alert ID: {selectedTask.alertId}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Subsystem Category</label>
                  <select
                    aria-label="Edit Subsystem Category"
                    value={editComponent}
                    onChange={(e) => setEditComponent(e.target.value as SubsystemName)}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                  >
                    {SUBSYSTEM_CATEGORY_OPTIONS.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Workflow Status</label>
                  <select
                    aria-label="Edit Workflow Status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as MaintenanceTask['status'])}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                  >
                    <option value="Upcoming">Upcoming (Open)</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Deferred">Deferred</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Task Description</label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Recommended Action</label>
                <input
                  type="text"
                  value={editRecommendedAction}
                  onChange={(e) => setEditRecommendedAction(e.target.value)}
                  placeholder="Recommended maintenance protocol..."
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Est. Cost ($)</label>
                  <input
                    type="number"
                    value={editCost}
                    onChange={(e) => setEditCost(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Due Date</label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Assigned Technician</label>
                <input
                  type="text"
                  value={editTech}
                  onChange={(e) => setEditTech(e.target.value)}
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-mono mb-1">Technician Findings / Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Inspection notes, sign-off verification..."
                  className="w-full p-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl font-medium"
                />
              </div>

              {editStatus === 'Completed' && selectedTask.alertId && (
                <label className="flex items-center space-x-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmResolveAlert}
                    onChange={(e) => setConfirmResolveAlert(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Confirm inspection passed & resolve linked Flight Alert
                  </span>
                </label>
              )}

              <div className="pt-2 flex flex-wrap justify-between items-center gap-3">
                <span className="text-[11px] font-mono text-slate-500 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Persisted to Neon PostgreSQL</span>
                </span>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTask(null)}
                    className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-xs font-semibold shadow-lg"
                  >
                    {isSaving ? 'Updating...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
