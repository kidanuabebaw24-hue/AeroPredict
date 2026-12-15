import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { DashboardPage } from '../pages/DashboardPage';
import { FleetPage } from '../pages/FleetPage';
import { AircraftDetailsPage } from '../pages/AircraftDetailsPage';
import { SensorsPage } from '../pages/SensorsPage';
import { PredictionsPage } from '../pages/PredictionsPage';
import { DigitalTwinPage } from '../pages/DigitalTwinPage';
import { MaintenancePage } from '../pages/MaintenancePage';
import { AlertsPage } from '../pages/AlertsPage';
import { AnalyticsPage } from '../pages/AnalyticsPage';
import { ReportsPage } from '../pages/ReportsPage';
import { SettingsPage } from '../pages/SettingsPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/fleet" element={<FleetPage />} />
      <Route path="/aircraft" element={<AircraftDetailsPage />} />
      <Route path="/sensors" element={<SensorsPage />} />
      <Route path="/predictions" element={<PredictionsPage />} />
      <Route path="/digital-twin" element={<DigitalTwinPage />} />
      <Route path="/maintenance" element={<MaintenancePage />} />
      <Route path="/alerts" element={<AlertsPage />} />
      <Route path="/analytics" element={<AnalyticsPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
