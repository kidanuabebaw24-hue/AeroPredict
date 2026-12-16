import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { AiAssistantPanel } from '../ai-assistant/AiAssistantPanel';
import { useFleetStore } from '../../store/useFleetStore';
import { useThemeStore } from '../../store/useThemeStore';

import { useTelemetrySocket, useSyncSocket } from '../../hooks/useTelemetrySocket';

interface ShellProps {
  children: React.ReactNode;
}

export const Shell: React.FC<ShellProps> = ({ children }) => {
  const location = useLocation();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const fetchFleetData = useFleetStore((s) => s.fetchFleetData);
  const selectedAircraftId = useFleetStore((s) => s.selectedAircraftId);
  const handleSocketTelemetry = useFleetStore((s) => s.handleSocketTelemetry);
  const handleSyncWorkOrder = useFleetStore((s) => s.handleSyncWorkOrder);
  const handleSyncPrediction = useFleetStore((s) => s.handleSyncPrediction);
  const handleSyncAlert = useFleetStore((s) => s.handleSyncAlert);
  const handleSyncAircraft = useFleetStore((s) => s.handleSyncAircraft);
  const handleSyncNotification = useFleetStore((s) => s.handleSyncNotification);
  const refreshDashboardOverview = useFleetStore((s) => s.refreshDashboardOverview);
  const refreshAnalyticsAndAudit = useFleetStore((s) => s.refreshAnalyticsAndAudit);
  const theme = useThemeStore((s) => s.theme);

  // Close mobile navigation drawer automatically on route change
  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [location.pathname]);

  // Fetch initial fleet data from backend on mount
  useEffect(() => {
    fetchFleetData();
  }, [fetchFleetData]);

  // Connect Socket.IO for real-time telemetry updates without triggering root layout state re-renders
  useTelemetrySocket(
    selectedAircraftId,
    (payload) => {
      handleSocketTelemetry(payload);
    },
    { trackState: false }
  );

  // Subscribe to application-wide real-time maintenance, prediction, alert, notification & dashboard sync events
  useSyncSocket({
    onWorkOrderCreated: handleSyncWorkOrder,
    onWorkOrderUpdated: handleSyncWorkOrder,
    onPredictionUpdated: handleSyncPrediction,
    onAlertUpdated: handleSyncAlert,
    onAircraftUpdated: handleSyncAircraft,
    onNotificationCreated: handleSyncNotification,
    onDashboardUpdated: () => {
      refreshDashboardOverview();
      refreshAnalyticsAndAudit();
    },
  });

  // Synchronize document.documentElement class on mount and theme change
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (theme === 'dark') {
        root.classList.add('dark');
        root.classList.remove('light');
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
      }
    }
  }, [theme]);

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-slate-100 dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-300">
      <Sidebar isMobileOpen={isMobileNavOpen} onCloseMobile={() => setIsMobileNavOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <Header onOpenMobileNav={() => setIsMobileNavOpen(true)} />
        <main className="flex-1 p-3.5 sm:p-5 md:p-8 pb-24 sm:pb-8 space-y-5 sm:space-y-6 md:space-y-8 overflow-y-auto overflow-x-hidden max-w-[1600px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Enterprise AI Copilot Panel */}
      <AiAssistantPanel />
    </div>
  );
};
