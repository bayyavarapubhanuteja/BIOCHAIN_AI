import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  Cpu,
  LayoutDashboard,
  Leaf,
  Map,
  Menu,
  PackageCheck,
  Route as RouteIcon,
  Settings as SettingsIcon,
  ShieldCheck,
  ShoppingCart,
  Sprout,
  UserCheck,
  X,
  ArrowLeft,
} from 'lucide-react';
import { PageKey, UserRole } from '../types';

interface NavItem {
  key: PageKey;
  label: string;
  icon: React.ReactNode;
  tag?: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Overview Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { key: 'map', label: 'Biomass Availability Map', icon: <Map className="w-4 h-4" /> },
  { key: 'forecasting', label: 'AI Biomass Forecasting', icon: <Sprout className="w-4 h-4" />, tag: 'AI' },
  { key: 'procurement', label: 'Smart Procurement', icon: <ShoppingCart className="w-4 h-4" /> },
  { key: 'suppliers', label: 'Supplier Intelligence', icon: <ShieldCheck className="w-4 h-4" />, tag: 'AI' },
  { key: 'aggregation', label: 'Aggregation Centres', icon: <Building2 className="w-4 h-4" /> },
  { key: 'routes', label: 'Route Optimization', icon: <RouteIcon className="w-4 h-4" /> },
  { key: 'digital-twin', label: 'Digital Twin Simulator', icon: <Cpu className="w-4 h-4" />, tag: 'Twin' },
  { key: 'inventory', label: 'Quality & Inventory', icon: <PackageCheck className="w-4 h-4" /> },
  { key: 'shortages', label: 'Supply Shortage Alerts', icon: <AlertTriangle className="w-4 h-4" /> },
  { key: 'analytics', label: 'Performance Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { key: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
];

interface DashboardLayoutProps {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  userRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  children: React.ReactNode;
}

export function DashboardLayout({
  activePage,
  onNavigate,
  userRole,
  onChangeRole,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#113826] text-white">
      {/* Brand */}
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
        <button
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-left group"
          title="Return to Landing Page"
        >
          <div className="w-9 h-9 rounded-lg bg-[#84cc16] text-[#0b2418] flex items-center justify-center font-extrabold shadow-xs">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
              BioChain AI
            </div>
            <div className="text-[11px] text-emerald-200/80">HPRGE · HP PowerLab 3.0</div>
          </div>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-emerald-100 hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role Switcher */}
      <div className="px-4 py-3 border-b border-white/10">
        <label className="text-[10px] uppercase tracking-wider text-emerald-200/70 font-semibold flex items-center gap-1.5 mb-1.5">
          <UserCheck className="w-3 h-3" /> Active Persona
        </label>
        <select
          value={userRole}
          onChange={(e) => onChangeRole(e.target.value as UserRole)}
          className="w-full bg-[#184b33] text-white text-xs rounded-lg px-2.5 py-1.5 border border-white/15 focus:outline-none focus:border-[#a3e635]"
        >
          <option value="CBG Plant Manager">CBG Plant Manager</option>
          <option value="Biomass Aggregator">Biomass Aggregator</option>
          <option value="Logistics Coordinator">Logistics Coordinator</option>
        </select>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                onNavigate(item.key);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[#84cc16] text-[#0b2418] font-semibold shadow-xs'
                  : 'text-emerald-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.tag && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                    isActive
                      ? 'bg-[#113826] text-[#a3e635]'
                      : 'bg-white/10 text-[#a3e635]'
                  }`}
                >
                  {item.tag}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="px-2.5 py-2 rounded-lg bg-[#0b2418]/70 text-[11px] text-emerald-100/80">
          <div className="flex items-center gap-1.5 font-semibold text-[#a3e635]">
            <Activity className="w-3.5 h-3.5" /> Demo Catchment Active
          </div>
          <p className="mt-0.5 text-[10px] text-emerald-200/70">
            Karnal–Panipat Synthetic Dataset (20 Villages · 50 Suppliers)
          </p>
        </div>
        <button
          onClick={() => onNavigate('landing')}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-emerald-100/80 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Overview Site
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f6f7f4]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-68 max-w-[85vw] h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#e3e7de] px-4 sm:px-6 min-h-14 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#e3e7de] text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm font-medium text-slate-600 flex items-center gap-2 truncate">
              <span className="font-semibold text-[#113826] shrink-0">HPCL Renewable & Green Energy (HPRGE)</span>
              <span className="hidden xl:inline text-slate-300">|</span>
              <span className="hidden xl:inline text-slate-500 truncate">
                PREDICT → AGGREGATE → PROCURE → OPTIMIZE → TRACK
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#edf2e7] text-[#2c4a22] border border-[#cddbc0] whitespace-nowrap">
              Simulated Demonstration Environment
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}
