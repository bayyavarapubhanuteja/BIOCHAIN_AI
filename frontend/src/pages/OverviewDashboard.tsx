import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  CheckCircle2,
  Factory,
  IndianRupee,
  Leaf,
  RefreshCw,
  ShieldCheck,
  TrendingDown,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DemoBanner, KpiCard, LoadingPanel, PageHeader } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { PageKey } from '../types';
import { formatINR, formatNumber } from '../utils/formatters';

export function OverviewDashboard({ onNavigate }: { onNavigate: (page: PageKey) => void }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboardOverview();
      setData(res);
    } catch (e: any) {
      setError(e.message || 'Failed to load dashboard overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingPanel label="Loading CBG plant KPIs and catchment analytics..." />;
  if (error || !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-sm">
        {error || 'Unable to load data'}
      </div>
    );
  }

  const { kpis, charts, action_centre, plant, metadata } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="CBG Plant Manager Overview"
        badge={plant.name}
        description={`${plant.region} · Real-time metrics derived from the centralized demonstration dataset`}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={load}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              onClick={() => onNavigate('procurement')}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#113826] text-white hover:bg-[#184b33]"
            >
              Run Smart Procurement
            </button>
          </div>
        }
      />

      <DemoBanner text={metadata.disclaimer} />

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Available Biomass"
          value={`${formatNumber(kpis.total_available_biomass_tonnes)} t`}
          subtitle="Standing across 20 catchment villages"
          icon={<Leaf className="w-5 h-5" />}
          accent="forest"
        />
        <KpiCard
          title="Verified Biomass"
          value={`${formatNumber(kpis.verified_biomass_tonnes)} t`}
          subtitle="Field-inspected & baled stock"
          icon={<ShieldCheck className="w-5 h-5" />}
          accent="olive"
        />
        <KpiCard
          title="Daily Plant Demand"
          value={`${formatNumber(kpis.daily_plant_demand_tonnes)} t/day`}
          subtitle="Target CBG digester feedstock"
          icon={<Factory className="w-5 h-5" />}
          accent="forest"
        />
        <KpiCard
          title="Predicted Supply Shortage"
          value={`${formatNumber(kpis.predicted_supply_shortage_tonnes)} t/day`}
          subtitle={
            kpis.predicted_supply_shortage_tonnes > 0
              ? 'Buffer drawdown or backup needed'
              : 'Sustainable inflow covers demand'
          }
          icon={<TrendingDown className="w-5 h-5" />}
          accent={kpis.predicted_supply_shortage_tonnes > 0 ? 'rose' : 'olive'}
        />
        <KpiCard
          title="Active Suppliers"
          value={`${kpis.active_suppliers_count} / ${kpis.total_suppliers_count}`}
          subtitle="Farmers & FPO aggregators"
          icon={<Users className="w-5 h-5" />}
          accent="olive"
        />
        <KpiCard
          title="Current Inventory"
          value={`${formatNumber(kpis.current_inventory_tonnes)} t`}
          subtitle={`Usable: ${formatNumber(kpis.usable_inventory_tonnes)} t (${Math.round(
            (kpis.current_inventory_tonnes / plant.storage_capacity_tonnes) * 100
          )}% cap)`}
          icon={<Boxes className="w-5 h-5" />}
          accent="forest"
        />
        <KpiCard
          title="Procurement Expenditure"
          value={formatINR(kpis.procurement_expenditure_inr)}
          subtitle={`Avg landed: ${formatINR(kpis.avg_cost_per_tonne_inr)}/tonne`}
          icon={<IndianRupee className="w-5 h-5" />}
          accent="amber"
        />
        <div className="bg-[#113826] text-white rounded-xl p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#a3e635] uppercase tracking-wide">
              End-to-End Quick Launch
            </p>
            <p className="mt-1.5 text-sm font-semibold">
              Test a 20% Biomass Drop in Digital Twin
            </p>
          </div>
          <button
            onClick={() => onNavigate('digital-twin')}
            className="mt-3 w-full py-2 rounded-lg bg-[#84cc16] text-[#0b2418] text-xs font-bold hover:bg-[#a3e635] transition-colors"
          >
            Open Digital Twin Simulator
          </button>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#112419]">Biomass Availability by Village</h2>
              <p className="text-xs text-slate-500">
                Paddy straw vs Wheat straw standing quantities across all 20 synthetic villages (tonnes)
              </p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.biomass_by_village} margin={{ top: 4, right: 12, left: 0, bottom: 48 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis
                  dataKey="village_name"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  angle={-38}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="paddy_tonnes" name="Paddy Straw (t)" stackId="a" fill="#113826" radius={[0, 0, 0, 0]} />
                <Bar dataKey="wheat_tonnes" name="Wheat Straw (t)" stackId="a" fill="#84cc16" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h2 className="text-sm font-bold text-[#112419]">Crop-Wise Biomass Distribution</h2>
          <p className="text-xs text-slate-500 mb-3">Regional feedstock mix across active suppliers</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.crop_distribution}
                  dataKey="tonnes"
                  nameKey="crop"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  <Cell fill="#113826" />
                  <Cell fill="#84cc16" />
                </Pie>
                <Tooltip formatter={(val: any) => `${val} tonnes`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#ecefe8]">
            {charts.crop_distribution.map((c: any) => (
              <div key={c.crop} className="text-center p-2 rounded-lg bg-[#f6f7f4]">
                <div className="text-xs text-slate-500">{c.crop}</div>
                <div className="text-sm font-bold text-[#113826]">
                  {formatNumber(c.tonnes)} t ({c.share_pct}%)
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h2 className="text-sm font-bold text-[#112419]">Supply vs Demand Forecast (10 Days)</h2>
          <p className="text-xs text-slate-500 mb-3">Expected daily verified supply vs plant demand</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.supply_demand_forecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="expected_supply_tonnes"
                  name="Expected Supply (t)"
                  stroke="#4b6b3c"
                  fill="#84cc16"
                  fillOpacity={0.28}
                />
                <Line
                  type="monotone"
                  dataKey="plant_demand_tonnes"
                  name="Plant Demand (t)"
                  stroke="#113826"
                  strokeWidth={2}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h2 className="text-sm font-bold text-[#112419]">Procurement Cost Trends</h2>
          <p className="text-xs text-slate-500 mb-3">Optimized vs baseline landed cost (INR/tonne)</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.procurement_cost_trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="optimized_cost_per_tonne"
                  name="Optimized (₹/t)"
                  stroke="#113826"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="baseline_cost_per_tonne"
                  name="Baseline (₹/t)"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h2 className="text-sm font-bold text-[#112419]">Yard Inventory Levels by Quality</h2>
          <p className="text-xs text-slate-500 mb-3">Approved, conditional & rejected stock (tonnes)</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.inventory_levels} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="zone" type="category" width={115} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="approved" name="Approved" stackId="q" fill="#113826" />
                <Bar dataKey="conditional" name="Conditional" stackId="q" fill="#d97706" />
                <Bar dataKey="rejected" name="Rejected" stackId="q" fill="#e11d48" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Action Centre */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#112419]">Operational Action Centre</h2>
            <p className="text-xs text-slate-500">
              Shortage warnings, delivery delay risks, quality alerts, and upcoming dispatch schedules
            </p>
          </div>
          <button
            onClick={() => onNavigate('shortages')}
            className="text-xs font-semibold text-[#113826] hover:underline"
          >
            Open Shortage Console →
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Shortages & Recommendations */}
          <div className="p-4 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#113826]">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Supply Shortage Watch
            </div>
            {action_centre.shortage_alerts.map((a: any, i: number) => (
              <div key={i} className="text-xs space-y-1">
                <p className="font-semibold text-[#112419]">{a.title}</p>
                <p className="text-slate-600">{a.detail}</p>
              </div>
            ))}
            <div className="pt-2 border-t border-[#e3e7de] space-y-1.5">
              <div className="text-[11px] font-semibold text-[#4b6b3c] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> AI Recommendations
              </div>
              {action_centre.recommendations.map((rec: string, i: number) => (
                <p key={i} className="text-[11px] text-slate-600 leading-snug">
                  • {rec}
                </p>
              ))}
            </div>
          </div>

          {/* Delivery Delays */}
          <div className="p-4 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#113826]">Supplier Delay Alerts</span>
              <button onClick={() => onNavigate('suppliers')} className="text-[11px] text-[#4b6b3c] hover:underline">
                View All
              </button>
            </div>
            <div className="space-y-2">
              {action_centre.delivery_delays.map((d: any) => (
                <div key={d.supplier_code} className="p-2 rounded-lg bg-white border border-[#e3e7de] text-xs">
                  <div className="font-semibold text-[#112419] flex justify-between">
                    <span className="truncate">{d.supplier_name}</span>
                    <span className="text-rose-700 font-bold shrink-0">+{d.avg_delay_hrs}h</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {d.village} · {d.risk_classification}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quality Alerts */}
          <div className="p-4 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#113826]">Low-Quality Biomass Alerts</span>
              <button onClick={() => onNavigate('inventory')} className="text-[11px] text-[#4b6b3c] hover:underline">
                Inspect
              </button>
            </div>
            <div className="space-y-2">
              {action_centre.quality_alerts.map((q: any) => (
                <div key={q.batch_code} className="p-2 rounded-lg bg-white border border-[#e3e7de] text-xs">
                  <div className="font-semibold text-[#112419] flex justify-between">
                    <span>{q.batch_code}</span>
                    <span
                      className={`text-[11px] font-bold ${
                        q.quality_status === 'Rejected' ? 'text-rose-700' : 'text-amber-700'
                      }`}
                    >
                      {q.quality_status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Moisture {q.moisture_pct}% · Contam {q.contamination_pct}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Collection Schedules */}
          <div className="p-4 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#113826] flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-[#4b6b3c]" /> Collection Schedule
              </span>
              <button onClick={() => onNavigate('routes')} className="text-[11px] text-[#4b6b3c] hover:underline">
                Routes
              </button>
            </div>
            <div className="space-y-2">
              {action_centre.upcoming_schedules.map((s: any) => (
                <div key={s.supplier_code} className="p-2 rounded-lg bg-white border border-[#e3e7de] text-xs">
                  <div className="font-semibold text-[#112419] flex justify-between">
                    <span className="truncate">{s.supplier_name}</span>
                    <span className="text-[#113826] font-bold shrink-0">{s.quantity_tonnes} t</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {s.village} · {s.biomass_type} · ETA {s.eta_hours}h
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
