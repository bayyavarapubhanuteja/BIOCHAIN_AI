import React, { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw, Route as RouteIcon, ShieldCheck, TrendingDown } from 'lucide-react';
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
import { DemoBanner, KpiCard, LoadingPanel, PageHeader } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { exportToCsv, formatINR } from '../utils/formatters';

export function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getPerformanceAnalytics();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <LoadingPanel label="Calculating dynamic baseline vs optimized analytics..." />;

  const { metrics_comparison, summary, demand_basis_tonnes } = data;
  const costRows = metrics_comparison.filter((m: any) => m.unit === 'INR');
  const operationalRows = metrics_comparison.filter((m: any) => m.unit !== 'INR');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Analytics"
        badge="Dynamically Calculated"
        description={`Side-by-side comparison of Baseline (Cheapest-First + Direct Trips) vs AI-Optimized Procurement & Routing at ${demand_basis_tonnes} t/day`}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportToCsv('biochain_performance_analytics.csv', metrics_comparison)}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Report CSV
            </button>
            <button
              onClick={load}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#113826] text-white hover:bg-[#184b33] flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Recompute
            </button>
          </div>
        }
      />

      <DemoBanner text="All comparisons below are computed live by executing both the Baseline and Optimized algorithms on the active database state. No static percentages or hardcoded savings are claimed." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Net Cost Delta"
          value={
            summary.net_cost_delta_inr <= 0
              ? `${formatINR(Math.abs(summary.net_cost_delta_inr))} Saved`
              : `+${formatINR(summary.net_cost_delta_inr)} Quality Premium`
          }
          subtitle={`Optimized: ${formatINR(summary.optimized_total_cost_inr)}`}
          icon={<TrendingDown className="w-5 h-5" />}
          accent={summary.net_cost_delta_inr <= 0 ? 'olive' : 'amber'}
        />
        <KpiCard
          title="Route Distance Saved"
          value={`${summary.distance_saved_km} km`}
          subtitle={`${summary.optimized_distance_km} km vs ${summary.baseline_distance_km} km baseline`}
          icon={<RouteIcon className="w-5 h-5" />}
          accent="forest"
        />
        <KpiCard
          title="Reliability Gain"
          value={`+${summary.reliability_improvement_pts} pts`}
          subtitle={`${summary.high_risk_tonnes_avoided} t high-risk exposure avoided`}
          icon={<ShieldCheck className="w-5 h-5" />}
          accent="olive"
        />
        <KpiCard
          title="Usable Inventory Coverage"
          value={`${summary.inventory_coverage_days} Days`}
          subtitle={`${summary.usable_inventory_tonnes} t usable stock on yard`}
          icon={<BarChart3 className="w-5 h-5" />}
          accent="forest"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419] mb-1">Financial Cost Comparison (INR)</h3>
          <p className="text-xs text-slate-500 mb-3">Procurement, transportation, and total landed costs</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="metric" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: any) => formatINR(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="baseline" name="Baseline Strategy" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="optimized" name="BioChain AI Optimized" fill="#113826" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419] mb-1">Operational & Reliability Metrics</h3>
          <p className="text-xs text-slate-500 mb-3">
            Distance (km), Fulfilment (%), Vehicle Utilization (%), Reliability & Quality scores
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={operationalRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="metric" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="baseline" name="Baseline Strategy" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="optimized" name="BioChain AI Optimized" fill="#84cc16" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Full Metrics Table */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#112419]">Calculated Metric Matrix</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#f6f7f4] text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">Metric</th>
                <th className="px-3 py-2.5 text-right">Baseline</th>
                <th className="px-3 py-2.5 text-right">Optimized</th>
                <th className="px-3 py-2.5 text-right">Calculated Difference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics_comparison.map((row: any) => {
                const diff = Math.round((row.optimized - row.baseline) * 100) / 100;
                return (
                  <tr key={row.metric}>
                    <td className="px-3 py-2.5 font-semibold text-[#112419]">{row.metric}</td>
                    <td className="px-3 py-2.5 text-right">
                      {row.unit === 'INR' ? formatINR(row.baseline) : `${row.baseline} ${row.unit}`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-[#113826]">
                      {row.unit === 'INR' ? formatINR(row.optimized) : `${row.optimized} ${row.unit}`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">
                      {diff > 0 ? '+' : ''}
                      {row.unit === 'INR' ? formatINR(diff) : `${diff} ${row.unit}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
