import React, { useState } from 'react';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AggregationCentresPage } from './pages/AggregationCentresPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BiomassMapPage } from './pages/BiomassMapPage';
import { DigitalTwinPage } from './pages/DigitalTwinPage';
import { ForecastingPage } from './pages/ForecastingPage';
import { InventoryPage } from './pages/InventoryPage';
import { LandingPage } from './pages/LandingPage';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { ProcurementPage } from './pages/ProcurementPage';
import { RouteOptimizationPage } from './pages/RouteOptimizationPage';
import { SettingsPage } from './pages/SettingsPage';
import { ShortageAlertsPage } from './pages/ShortageAlertsPage';
import { SupplierIntelligencePage } from './pages/SupplierIntelligencePage';
import { PageKey, UserRole } from './types';

export function App() {
  const [page, setPage] = useState<PageKey>('landing');
  const [userRole, setUserRole] = useState<UserRole>('CBG Plant Manager');

  if (page === 'landing') {
    return (
      <LandingPage
        onEnterApp={(target = 'dashboard') => setPage(target)}
        userRole={userRole}
        onChangeRole={setUserRole}
      />
    );
  }

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return <OverviewDashboard onNavigate={setPage} />;
      case 'map':
        return <BiomassMapPage />;
      case 'forecasting':
        return <ForecastingPage />;
      case 'procurement':
        return <ProcurementPage />;
      case 'suppliers':
        return <SupplierIntelligencePage />;
      case 'aggregation':
        return <AggregationCentresPage />;
      case 'routes':
        return <RouteOptimizationPage />;
      case 'digital-twin':
        return <DigitalTwinPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'shortages':
        return <ShortageAlertsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewDashboard onNavigate={setPage} />;
    }
  };

  return (
    <DashboardLayout
      activePage={page}
      onNavigate={setPage}
      userRole={userRole}
      onChangeRole={setUserRole}
    >
      {renderPage()}
    </DashboardLayout>
  );
}

export default App;
