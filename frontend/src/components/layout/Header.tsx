import React, { useState, useEffect } from 'react';
import { useFleetStore } from '../../store/useFleetStore';
import { useThemeStore } from '../../store/useThemeStore';
import {
  Search,
  Bell,
  Moon,
  Sun,
  Plane,
  ChevronDown,
  X,
  Activity,
  Menu
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  onOpenMobileNav?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileNav }) => {
  const navigate = useNavigate();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const fleet = useFleetStore((s) => s.fleet);
  const alerts = useFleetStore((s) => s.alerts);
  const notifications = useFleetStore((s) => s.notifications);
  const markNotificationRead = useFleetStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useFleetStore((s) => s.markAllNotificationsRead);
  const searchQuery = useFleetStore((s) => s.searchQuery);
  const setSearchQuery = useFleetStore((s) => s.setSearchQuery);
  const setSelectedAircraftId = useFleetStore((s) => s.setSelectedAircraftId);
  const isLiveSimulating = useFleetStore((s) => s.isLiveSimulating);
  const toggleLiveSimulation = useFleetStore((s) => s.toggleLiveSimulation);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchExpanded, setIsMobileSearchExpanded] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [utcTime, setUtcTime] = useState<string>('');

  // Operational Clock update
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setUtcTime(now.toUTCString().slice(17, 25) + ' UTC');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const unreadAlerts = alerts.filter((a) => !a.acknowledged);

  const searchResults = searchQuery.trim() === '' ? [] : fleet.filter(
    (a) =>
      a.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.tailNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.name && a.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      a.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.airline.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 5);

  const handleSelectSearchResult = (aircraftId: string) => {
    setSelectedAircraftId(aircraftId);
    setSearchQuery('');
    setIsSearchOpen(false);
    setIsMobileSearchExpanded(false);
    navigate('/aircraft');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1220]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-3 sm:px-6 py-2.5 sm:py-3 transition-colors duration-300">
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile Hamburger + Logo (< lg) and Desktop Search Input */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="lg:hidden flex items-center gap-2 shrink-0 min-w-0"
            aria-label="AeroPredict AI Home"
          >
            <img src="/logo.png" alt="AeroPredict AI" className="h-8 w-auto object-contain" />
            <span className="hidden sm:inline md:hidden text-xs font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              AeroPredict AI
            </span>
          </button>

          {/* Desktop/Tablet Search Input Bar */}
          <div className="relative hidden md:block flex-1 max-w-xl min-w-0">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Search Ethiopian Fleet (ET-ATY Ertale, ET-AUA Axum, A350, B787)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(true)}
                className="w-full pl-10 pr-8 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-medium transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Search Dropdown Results */}
            {isSearchOpen && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 divide-y divide-slate-100 dark:divide-slate-800">
                {searchResults.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => handleSelectSearchResult(a.id)}
                    className="p-3 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                        <Plane className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-2 truncate">
                          <span>{a.tailNumber} {a.name ? `"${a.name}"` : ''}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">({a.id})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {a.model} • {a.airline}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${a.riskLevel === 'Critical'
                            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                            : a.riskLevel === 'Warning'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          }`}
                      >
                        Health: {a.healthScore}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Nav Utilities */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 lg:space-x-4 shrink-0">
          {/* Mobile Search Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileSearchExpanded((prev) => !prev)}
            aria-label="Toggle fleet search"
            className="md:hidden p-2 bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-300 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Ethiopian Hub Badge */}
          <div className="hidden xl:flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
            <span>ADD HUB</span>
          </div>

          {/* Live Telemetry Stream Indicator */}
          <button
            type="button"
            onClick={toggleLiveSimulation}
            className={`hidden lg:flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${isLiveSimulating
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800'
              }`}
          >
            <Activity className={`w-3.5 h-3.5 ${isLiveSimulating ? 'animate-pulse' : ''}`} />
            <span>{isLiveSimulating ? 'TELEMETRY LIVE' : 'STREAM PAUSED'}</span>
          </button>

          {/* UTC Operational Clock */}
          <div className="hidden sm:flex flex-col text-right font-mono text-[11px]">
            <span className="text-slate-500 dark:text-slate-400 text-[9px] uppercase tracking-wider">ADDIS TIME</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">{utcTime || '13:24:00 UTC'}</span>
          </div>

          {/* Notifications Drawer Toggle */}
          <div className="sm:relative">
            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(!isNotificationsOpen);
                setIsProfileOpen(false);
              }}
              aria-label="Flight alerts notifications"
              className="relative p-2 sm:p-2.5 bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-300 transition-colors"
            >
              {(() => {
                const unreadNotifs = notifications.filter((n) => !n.isRead);
                const totalBadge = unreadAlerts.length + unreadNotifs.length;
                return (
                  <>
                    <Bell className="w-4 h-4" />
                    {totalBadge > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white rounded-full text-[9px] sm:text-[10px] font-bold flex items-center justify-center animate-bounce shadow">
                        {totalBadge}
                      </span>
                    )}
                  </>
                );
              })()}
            </button>

            {/* Notifications Popover */}
            {isNotificationsOpen && (
              <div className="fixed left-3 right-3 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    Operations Alerts & MRO ({unreadAlerts.length + notifications.filter((n) => !n.isRead).length})
                  </span>
                  <div className="flex items-center gap-2">
                    {notifications.some((n) => !n.isRead) && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsNotificationsOpen(false)}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="max-h-72 sm:max-h-80 overflow-y-auto space-y-2 pr-1">
                  {notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (!n.isRead) markNotificationRead(n.id);
                        setIsNotificationsOpen(false);
                        navigate('/maintenance');
                      }}
                      className={`p-3 rounded-xl border text-xs space-y-1 cursor-pointer transition-colors ${
                        !n.isRead
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-900 dark:text-white'
                          : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div className="flex justify-between gap-2 font-bold">
                        <span className="truncate">{n.title}</span>
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-1" />}
                      </div>
                      <p className="text-[11px] leading-snug">{n.message}</p>
                    </div>
                  ))}
                  {unreadAlerts.length === 0 && notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      All system alerts acknowledged. Ethiopian fleet operating normally.
                    </div>
                  ) : (
                    unreadAlerts.map((alt) => (
                      <div
                        key={alt.id}
                        className={`p-3 rounded-xl border text-xs space-y-1 ${alt.severity === 'Critical'
                            ? 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-200'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-200'
                          }`}
                      >
                        <div className="flex justify-between gap-2 font-bold">
                          <span className="truncate">{alt.tailNumber} • {alt.component}</span>
                          <span className="text-[10px] opacity-80 shrink-0">{alt.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">{alt.title}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 dark:border-slate-800 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationsOpen(false);
                      navigate('/alerts');
                    }}
                    className="py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline text-center"
                  >
                    Fleet Alerts →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationsOpen(false);
                      navigate('/maintenance');
                    }}
                    className="py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline text-center"
                  >
                    Work Orders →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle Button (Dark / Light) */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 sm:p-2.5 bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl transition-all duration-200 shadow-sm"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" />
            ) : (
              <Moon className="w-4 h-4 text-emerald-600" />
            )}
          </button>

          {/* User Profile Dropdown */}
          <div className="sm:relative">
            <button
              type="button"
              onClick={() => {
                setIsProfileOpen(!isProfileOpen);
                setIsNotificationsOpen(false);
              }}
              aria-label="User profile menu"
              className="flex items-center space-x-2 md:space-x-3 p-1 sm:p-1.5 md:pr-3 bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl transition-all"
            >
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-tr from-emerald-600 via-yellow-500 to-red-600 flex items-center justify-center font-bold text-white text-xs shadow-md">
                AB
              </div>
              <div className="hidden lg:block text-left text-xs">
                <div className="font-bold text-slate-900 dark:text-white leading-tight">Dr. Abera Bekele</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Chief Ethiopian MRO Architect</div>
              </div>
              <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
            </button>

            {isProfileOpen && (
              <div className="fixed left-3 right-3 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-50 p-2 text-xs space-y-1">
                <div className="p-2.5 border-b border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-slate-900 dark:text-white">Dr. Abera Bekele</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">abera.bekele@ethiopianairlines.com</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-1 font-bold">Clearance: Level 5 MRO Admin</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full text-left p-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  System & Model Settings
                </button>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(false)}
                  className="w-full text-left p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  Disconnect Session
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Mobile Search Bar (< md) */}
      {isMobileSearchExpanded && (
        <div className="md:hidden mt-2.5 relative">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              autoFocus
              placeholder="Search Ethiopian Fleet (ET-ATY, A350, B787)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              className="w-full pl-10 pr-8 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isSearchOpen && searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 divide-y divide-slate-100 dark:divide-slate-800">
              {searchResults.map((a) => (
                <div
                  key={a.id}
                  onClick={() => handleSelectSearchResult(a.id)}
                  className="p-3 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <Plane className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {a.tailNumber} {a.name ? `"${a.name}"` : ''}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {a.model} • {a.airline}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                    {a.healthScore}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
