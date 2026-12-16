import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Plane, 
  Activity, 
  Brain, 
  Wrench, 
  AlertTriangle, 
  BarChart3, 
  FileSpreadsheet, 
  Settings, 
  Layers,
  Boxes,
  X
} from 'lucide-react';
import { useFleetStore } from '../../store/useFleetStore';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/fleet', label: 'Fleet Directory', icon: Plane },
  { path: '/aircraft', label: 'Aircraft Details', icon: Layers },
  { path: '/sensors', label: 'Sensors Telemetry', icon: Activity },
  { path: '/predictions', label: 'AI Predictions', icon: Brain },
  { path: '/digital-twin', label: 'Digital Twin', icon: Boxes },
  { path: '/maintenance', label: 'MRO Work Orders', icon: Wrench },
  { path: '/alerts', label: 'Flight Alerts', icon: AlertTriangle },
  { path: '/analytics', label: 'Reliability Analytics', icon: BarChart3 },
  { path: '/reports', label: 'Audit Reports', icon: FileSpreadsheet },
  { path: '/settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen = false, onCloseMobile }) => {
  const alerts = useFleetStore((s) => s.alerts);
  const metrics = useFleetStore((s) => s.metrics);
  const isLiveSimulating = useFleetStore((s) => s.isLiveSimulating);
  const toggleLiveSimulation = useFleetStore((s) => s.toggleLiveSimulation);
  const unreadAlertCount = alerts.filter((a) => !a.acknowledged).length;

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const renderSidebarBody = (isDrawer: boolean) => (
    <>
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
        {/* Official AeroPredict AI Logo Header */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800/80 flex flex-col items-center justify-center space-y-1.5 shrink-0 bg-slate-50/50 dark:bg-slate-900/30 relative">
          {isDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="absolute top-3 right-3 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <NavLink
            to="/"
            onClick={() => isDrawer && onCloseMobile?.()}
            className="block w-full text-center hover:opacity-95 transition-opacity"
          >
            <img
              src="/logo.png"
              alt="AeroPredict AI"
              className="h-16 lg:h-20 w-auto max-w-full mx-auto object-contain filter drop-shadow-md transform hover:scale-102 transition-transform"
            />
          </NavLink>
          <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>ETHIOPIAN AIRLINES MRO</span>
          </div>
        </div>

        {/* Scrollable Navigation Items */}
        <nav className="p-3 space-y-1 overflow-y-auto flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isAlerts = item.path === '/alerts';

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => isDrawer && onCloseMobile?.()}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 lg:py-2 rounded-xl text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-md shadow-emerald-600/20 border border-emerald-400/30'
                      : 'text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900/80'
                  }`
                }
              >
                <div className="flex items-center space-x-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>

                {isAlerts && unreadAlertCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold font-mono">
                    {unreadAlertCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Ethiopian Airlines Hub Footer Box */}
      <div className="p-3 m-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5 shrink-0">
        {isDrawer && (
          <button
            type="button"
            onClick={toggleLiveSimulation}
            className={`w-full mb-2 flex items-center justify-center space-x-2 px-3 py-1.5 rounded-lg border text-[11px] font-mono transition-all ${
              isLiveSimulating
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800'
            }`}
          >
            <Activity className={`w-3.5 h-3.5 ${isLiveSimulating ? 'animate-pulse' : ''}`} />
            <span>{isLiveSimulating ? 'TELEMETRY LIVE' : 'STREAM PAUSED'}</span>
          </button>
        )}
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 font-mono text-[10px] uppercase font-bold">
          <span>ADD HUB (BOLE MRO)</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center space-x-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>ONLINE</span>
          </span>
        </div>
        <div className="flex justify-between font-bold text-[11px]">
          <span className="text-slate-700 dark:text-slate-300">Fleet Tracked:</span>
          <span className="text-slate-900 dark:text-white font-mono">{metrics.totalFleetCount} Aircraft</span>
        </div>
        <div className="flex justify-between text-[11px]">
          <span className="text-slate-600 dark:text-slate-400">Hub Availability:</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{metrics.fleetAvailabilityPercent}%</span>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar (preserved on 1024px+) */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-white dark:bg-[#0B1220] border-r border-slate-200 dark:border-slate-800/80 flex-col justify-between h-screen sticky top-0 z-30 select-none transition-colors duration-300 overflow-hidden">
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile & Tablet Slide-Out Navigation Drawer (< 1024px) */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-[#0B1220] border-r border-slate-200 dark:border-slate-800/80 flex flex-col justify-between shadow-2xl select-none overflow-hidden">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
