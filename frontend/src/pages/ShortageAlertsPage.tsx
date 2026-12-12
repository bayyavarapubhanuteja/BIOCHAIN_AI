import React, { useEffect, useState } from 'react';
import { AlertTriangle, Building2, ShieldCheck, Truck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard, LoadingPanel, PageHeader, RiskBadge } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { formatINR } from '../utils/formatters';

export function ShortageAlertsPage() {
  const [dailyDemand, setDailyDemand] = useState(100);
  const [supplyPct, setSupplyPct] = useState(72);
  const [horizonDays, setHorizonDays] = useState(7);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const runAnalysis = async (d = dailyDemand, sp = supplyPct, hd = horizonDays) => {
    setLoading(true);
    try {
      const res = await api.analyzeShortages({
        daily_demand_tonnes: d,
        expected_supply_pct: sp,
        horizon_days: hd,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis();
  }, []);

  if (loading && !data) return <LoadingPanel label="Detecting supply-demand gaps across horizon..." />;

  const { summary, periods, recommended_additional_suppliers, suggested_aggregation_centres, revised_transport } =
    data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supply Shortage Alerts & Mitigation"
        badge="Gap Detection + Contingency Dispatch"
        description="Detect supply-demand gaps across delivery periods and automatically recommend backup suppliers, hubs, and revised transport"
      />

      {/* Interactive Controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAnalysis();
        }}
        className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs grid sm:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Plant Daily Demand (tonnes)
          </label>
          <input
            type="number"
            min={20}
            max={500}
            value={dailyDemand}
            onChange={(e) => setDailyDemand(Number(e.target.value))}
            className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Expected Primary Supply Rate: <strong className="text-[#113826]">{supplyPct}%</strong>
          </label>
          <input
            type="range"
            min={40}
            max={120}
            step={2}
            value={supplyPct}
            onChange={(e) => setSupplyPct(Number(e.target.value))}
            className="w-full accent-[#113826]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Horizon (Days)</label>
          <select
            value={horizonDays}
            onChange={(e) => setHorizonDays(Number(e.target.value))}
            className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
          >
            <option value={7}>7 Days</option>
            <option value={14}>14 Days</option>
            <option value={21}>21 Days</option>
          </select>
        </div>
        <button
          type="submit"
          className="py-2 rounded-lg bg-[#113826] text-white text-xs font-bold hover:bg-[#184b33]"
        >
          Recalculate Shortage Plan
        </button>
      </form>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Plant Daily Demand"
          value={`${summary.plant_demand_tonnes} t`}
          subtitle="Target feedstock requirement"
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <KpiCard
          title="Expected Primary Supply"
          value={`${summary.expected_supply_tonnes} t`}
          subtitle={`At ${supplyPct}% expected arrival rate`}
          icon={<ShieldCheck className="w-5 h-5" />}
          accent="olive"
        />
        <KpiCard
          title="Potential Shortage Gap"
          value={`${summary.potential_shortage_tonnes} t/day`}
          subtitle={`${summary.shortage_pct}% shortfall (${summary.affected_periods_count} periods affected)`}
          icon={<AlertTriangle className="w-5 h-5" />}
          accent={summary.potential_shortage_tonnes > 0 ? 'rose' : 'olive'}
        />
        <KpiCard
          title="Revised Transport Needed"
          value={`${revised_transport.vehicles_required} Vehicles`}
          subtitle={`${revised_transport.total_route_distance_km} km · ${formatINR(
            revised_transport.estimated_transport_cost_inr
          )}`}
          icon={<Truck className="w-5 h-5" />}
          accent="amber"
        />
      </div>

      {/* Period Gap Chart */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
        <h3 className="text-sm font-bold text-[#112419] mb-1">
          Delivery Period Supply-Demand Gap Analysis
        </h3>
        <p className="text-xs text-slate-500 mb-3">
          Daily expected inflow vs plant demand and uncovered shortage (tonnes)
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={periods}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="expected_supply_tonnes" name="Expected Supply (t)" stackId="s" fill="#113826" />
              <Bar dataKey="shortage_tonnes" name="Shortage Gap (t)" stackId="s" fill="#e11d48" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recommendations Grid */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#112419]">
            Recommended Additional Backup Suppliers
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#f6f7f4] text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2">Supplier</th>
                  <th className="px-3 py-2">Village</th>
                  <th className="px-3 py-2">Crop</th>
                  <th className="px-3 py-2 text-right">Available</th>
                  <th className="px-3 py-2 text-right">Price/t</th>
                  <th className="px-3 py-2 text-right">Reliability</th>
                  <th className="px-3 py-2">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recommended_additional_suppliers.map((s: any) => (
                  <tr key={s.supplier_code}>
                    <td className="px-3 py-2 font-semibold text-[#112419]">{s.name}</td>
                    <td className="px-3 py-2">{s.village_name}</td>
                    <td className="px-3 py-2">{s.biomass_type}</td>
                    <td className="px-3 py-2 text-right font-bold">{s.available_quantity_tonnes} t</td>
                    <td className="px-3 py-2 text-right">{formatINR(s.price_per_tonne_inr)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                      {s.reliability_score}/100
                    </td>
                    <td className="px-3 py-2">
                      <RiskBadge risk={s.risk_classification} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#112419] flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" /> Alternative Collection Centres (Spare Capacity)
          </h3>
          <div className="space-y-2.5">
            {suggested_aggregation_centres.map((c: any) => (
              <div key={c.centre_code} className="p-3.5 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] text-xs space-y-1">
                <div className="flex items-center justify-between font-bold text-[#112419]">
                  <span>{c.name}</span>
                  <span className="text-emerald-700">{c.spare_capacity_tonnes} t spare</span>
                </div>
                <div className="text-slate-600">
                  Distance to plant: {c.distance_to_plant_km} km · Operating cost:{' '}
                  {formatINR(c.operating_cost_per_tonne_inr)}/t
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
