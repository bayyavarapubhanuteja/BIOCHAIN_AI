import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, ShieldAlert, ShoppingCart } from 'lucide-react';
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
import { LoadingPanel, PageHeader, RiskBadge } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { exportToCsv, formatINR, formatNumber } from '../utils/formatters';

export function ProcurementPage() {
  const [params, setParams] = useState({
    required_quantity_tonnes: 100,
    max_budget_inr: 340000,
    max_radius_km: 45,
    preferred_crop: 'All',
    min_quality_score: 70,
    min_reliability_score: 65,
    delivery_deadline_hrs: 24,
    exclude_high_risk: true,
    save_plan: true,
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const runOptimization = async (p = params) => {
    setRunning(true);
    try {
      const res = await api.optimizeProcurement(p);
      setResult(res);
    } finally {
      setLoading(false);
      setRunning(false);
    }
  };

  useEffect(() => {
    runOptimization(params);
  }, []);

  if (loading && !result) return <LoadingPanel label="Running SciPy HiGHS Procurement Optimizer..." />;

  const opt = result?.optimized_plan;
  const base = result?.cheapest_first_baseline;
  const comp = result?.comparison;

  const comparisonChartData = result
    ? [
        {
          name: 'Procurement Cost',
          Baseline: base.procurement_cost_inr,
          Optimized: opt.procurement_cost_inr,
        },
        {
          name: 'Transport Cost',
          Baseline: base.transport_cost_inr,
          Optimized: opt.transport_cost_inr,
        },
        {
          name: 'Total Cost',
          Baseline: base.total_cost_inr,
          Optimized: opt.total_cost_inr,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Procurement Optimizer"
        badge="SciPy HiGHS LP + Reliability Gating"
        description="Minimize total landed cost (Procurement + Transport) subject to quality, reliability, budget, radius, and deadline constraints"
        actions={
          opt && (
            <button
              onClick={() => exportToCsv('biochain_optimized_procurement.csv', opt.allocations)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Plan CSV
            </button>
          )
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Constraints Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runOptimization();
          }}
          className="lg:col-span-4 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-4"
        >
          <h2 className="text-sm font-bold text-[#112419] flex items-center gap-2 border-b border-[#ecefe8] pb-3">
            <ShoppingCart className="w-4 h-4 text-[#4b6b3c]" /> Procurement Constraints
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Required Biomass (t)
              </label>
              <input
                type="number"
                min={5}
                max={1500}
                value={params.required_quantity_tonnes}
                onChange={(e) =>
                  setParams({ ...params, required_quantity_tonnes: Math.max(1, Number(e.target.value)) })
                }
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Max Budget (INR)
              </label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={params.max_budget_inr}
                onChange={(e) =>
                  setParams({ ...params, max_budget_inr: Math.max(1000, Number(e.target.value)) })
                }
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Preferred Crop
              </label>
              <select
                value={params.preferred_crop}
                onChange={(e) => setParams({ ...params, preferred_crop: e.target.value })}
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
              >
                <option value="All">All Crops</option>
                <option value="Paddy Straw">Paddy Straw</option>
                <option value="Wheat Straw">Wheat Straw</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Delivery Deadline (hrs)
              </label>
              <input
                type="number"
                min={4}
                max={72}
                value={params.delivery_deadline_hrs}
                onChange={(e) =>
                  setParams({ ...params, delivery_deadline_hrs: Math.max(4, Number(e.target.value)) })
                }
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Max Procurement Radius: <strong className="text-[#113826]">{params.max_radius_km} km</strong>
            </label>
            <input
              type="range"
              min={10}
              max={70}
              step={1}
              value={params.max_radius_km}
              onChange={(e) => setParams({ ...params, max_radius_km: Number(e.target.value) })}
              className="w-full accent-[#113826]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Minimum Quality Score: <strong className="text-[#113826]">{params.min_quality_score}/100</strong>
            </label>
            <input
              type="range"
              min={40}
              max={92}
              step={1}
              value={params.min_quality_score}
              onChange={(e) => setParams({ ...params, min_quality_score: Number(e.target.value) })}
              className="w-full accent-[#113826]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Minimum Supplier Reliability:{' '}
              <strong className="text-[#113826]">{params.min_reliability_score}/100</strong>
            </label>
            <input
              type="range"
              min={40}
              max={92}
              step={1}
              value={params.min_reliability_score}
              onChange={(e) => setParams({ ...params, min_reliability_score: Number(e.target.value) })}
              className="w-full accent-[#113826]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={params.exclude_high_risk}
              onChange={(e) => setParams({ ...params, exclude_high_risk: e.target.checked })}
              className="rounded accent-[#113826]"
            />
            Exclude ML-classified "High Risk" suppliers
          </label>

          <button
            type="submit"
            disabled={running}
            className="w-full py-2.5 rounded-xl bg-[#113826] text-white text-xs font-bold hover:bg-[#184b33] transition-colors disabled:opacity-60"
          >
            {running ? 'Solving Optimization...' : 'Run Smart Procurement Optimizer'}
          </button>
        </form>

        {/* Results & Comparison */}
        {result && (
          <div className="lg:col-span-8 space-y-5">
            {/* Feasibility Banner */}
            {result.is_feasible ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  <strong>Feasible Plan Found:</strong> Allocated {opt.total_allocated_tonnes} t across{' '}
                  {opt.selected_suppliers_count} reliable suppliers ({result.eligible_pool_count} eligible,{' '}
                  {result.excluded_count} filtered out).
                </span>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                  Constraints Make Full Demand Infeasible — Unmet Demand: {opt.unmet_demand_tonnes} t
                </div>
                {result.infeasibility_reasons.map((r: string, i: number) => (
                  <p key={i} className="pl-6">• {r}</p>
                ))}
              </div>
            )}

            {/* Side-by-side Strategy Cards */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-[#113826] text-white rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#a3e635]">
                    AI-Optimized Selection
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-white/10">
                    {opt.demand_fulfilment_pct}% Fulfilled
                  </span>
                </div>
                <div className="text-2xl font-extrabold">{formatINR(opt.total_cost_inr)}</div>
                <div className="grid grid-cols-2 gap-2 text-xs text-emerald-100/85 pt-2 border-t border-white/10">
                  <div>Procurement: <strong>{formatINR(opt.procurement_cost_inr)}</strong></div>
                  <div>Transport: <strong>{formatINR(opt.transport_cost_inr)}</strong></div>
                  <div>Avg Reliability: <strong className="text-[#a3e635]">{opt.weighted_reliability_score}/100</strong></div>
                  <div>Avg Quality: <strong>{opt.weighted_quality_score}/100</strong></div>
                  <div>Suppliers: <strong>{opt.selected_suppliers_count}</strong></div>
                  <div>Unmet: <strong>{opt.unmet_demand_tonnes} t</strong></div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#e3e7de] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Cheapest-First Baseline
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-medium">
                    {base.high_risk_tonnes_exposed} t High-Risk Exposed
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-[#112419]">{formatINR(base.total_cost_inr)}</div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <div>Procurement: <strong>{formatINR(base.procurement_cost_inr)}</strong></div>
                  <div>Transport: <strong>{formatINR(base.transport_cost_inr)}</strong></div>
                  <div>Avg Reliability: <strong className="text-rose-700">{base.weighted_reliability_score}/100</strong></div>
                  <div>Avg Quality: <strong>{base.weighted_quality_score}/100</strong></div>
                  <div>Reliability Gain: <strong className="text-emerald-700">+{comp.reliability_gain_pts} pts</strong></div>
                  <div>Quality Gain: <strong className="text-emerald-700">+{comp.quality_gain_pts} pts</strong></div>
                </div>
              </div>
            </div>

            {/* Cost Comparison Chart */}
            <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#112419] mb-1">
                Calculated Cost Breakdown: Cheapest-First vs AI-Optimized
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                Avoids {comp.high_risk_tonnes_avoided} tonnes from unreliable high-moisture suppliers while optimizing landed cost
              </p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Baseline" name="Cheapest-First Baseline" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Optimized" name="AI-Optimized Plan" fill="#113826" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Selected Suppliers Table */}
      {opt && (
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#112419]">Selected Supplier Allocations</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#f6f7f4] text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2.5">Supplier</th>
                  <th className="px-3 py-2.5">Village</th>
                  <th className="px-3 py-2.5">Crop</th>
                  <th className="px-3 py-2.5 text-right">Allocated</th>
                  <th className="px-3 py-2.5 text-right">Price/t</th>
                  <th className="px-3 py-2.5 text-right">Dist</th>
                  <th className="px-3 py-2.5 text-right">Quality</th>
                  <th className="px-3 py-2.5 text-right">Reliability</th>
                  <th className="px-3 py-2.5 text-right">Total Cost</th>
                  <th className="px-3 py-2.5">Selection Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {opt.allocations.map((a: any) => (
                  <tr key={a.supplier_code} className="hover:bg-[#fafbf9]">
                    <td className="px-3 py-2.5 font-semibold text-[#112419]">
                      {a.name}
                      <div className="text-[11px] font-normal text-slate-400">{a.supplier_code}</div>
                    </td>
                    <td className="px-3 py-2.5">{a.village_name}</td>
                    <td className="px-3 py-2.5">{a.biomass_type}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-[#113826]">
                      {formatNumber(a.allocated_tonnes)} t
                    </td>
                    <td className="px-3 py-2.5 text-right">{formatINR(a.price_per_tonne_inr)}</td>
                    <td className="px-3 py-2.5 text-right">{a.distance_km} km</td>
                    <td className="px-3 py-2.5 text-right">{a.quality_score}/100</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="font-semibold text-emerald-700">{a.reliability_score}/100</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">{formatINR(a.total_cost_inr)}</td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-600 max-w-xs">{a.selection_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bypassed Cheap / Risky Suppliers & Alternatives */}
      {result?.bypassed_suppliers?.length > 0 && (
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-700" />
            <h3 className="text-sm font-bold text-[#112419]">
              Low-Price / High-Risk Suppliers Bypassed & Recommended Alternatives
            </h3>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {result.bypassed_suppliers.map((b: any) => (
              <div key={b.supplier_code} className="p-3.5 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <strong className="text-[#112419]">{b.name}</strong> ({b.village_name}) ·{' '}
                    <span className="text-slate-600">{formatINR(b.price_per_tonne_inr)}/t</span>
                  </div>
                  <RiskBadge risk={b.risk_classification} />
                </div>
                <div className="text-[11px] text-rose-700">
                  Bypassed: {b.exclusion_reasons.join(' · ')}
                </div>
                {b.recommended_alternatives?.length > 0 && (
                  <div className="pt-1.5 border-t border-[#dce1d6] space-y-1">
                    <div className="text-[11px] font-semibold text-[#113826]">Recommended Replacements:</div>
                    {b.recommended_alternatives.map((alt: any) => (
                      <div key={alt.supplier_code} className="text-[11px] text-slate-600">
                        • <strong>{alt.name}</strong> ({alt.village_name}): {alt.recommendation_reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
