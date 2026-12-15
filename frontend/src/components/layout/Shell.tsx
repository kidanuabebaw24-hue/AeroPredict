import React, { useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { AiAssistantPanel } from '../ai-assistant/AiAssistantPanel';
import { useFleetStore } from '../../store/useFleetStore';
import { useThemeStore } from '../../store/useThemeStore';

import { useTelemetrySocket } from '../../hooks/useTelemetrySocket';

interface ShellProps {
  children: React.ReactNode;
}

export const Shell: React.FC<ShellProps> = ({ children }) => {
  const fetchFleetData = useFleetStore((s) => s.fetchFleetData);
  const selectedAircraftId = useFleetStore((s) => s.selectedAircraftId);
  const handleSocketTelemetry = useFleetStore((s) => s.handleSocketTelemetry);
  const theme = useThemeStore((s) => s.theme);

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
    <div className="flex min-h-screen bg-slate-100 dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-300">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-6 md:p-8 space-y-8 overflow-y-auto max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Enterprise AI Copilot Panel */}
      <AiAssistantPanel />
    </div>
  );
};
