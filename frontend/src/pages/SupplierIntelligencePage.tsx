import React, { useEffect, useState } from 'react';
import { AlertTriangle, Download, Power, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { DemoBanner, LoadingPanel, PageHeader, RiskBadge } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { exportToCsv, formatINR } from '../utils/formatters';

const RISK_COLORS: Record<string, string> = {
  'Highly Reliable': '#10b981',
  'Moderately Reliable': '#d97706',
  'High Risk': '#e11d48',
};

export function SupplierIntelligencePage() {
  const [data, setData] = useState<any>(null);
  const [riskFilter, setRiskFilter] = useState('All');
  const [cropFilter, setCropFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [togglingCode, setTogglingCode] = useState<string | null>(null);

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const res = await api.getSuppliers(riskFilter, cropFilter);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, [riskFilter, cropFilter]);

  const handleToggle = async (supplierCode: string, current: boolean) => {
    setTogglingCode(supplierCode);
    try {
      await api.toggleSupplierAvailability(supplierCode, !current);
      await loadSuppliers();
    } finally {
      setTogglingCode(null);
    }
  };

  if (loading && !data) return <LoadingPanel label="Running Random Forest Supplier Reliability Classifier..." />;

  const suppliers = data?.suppliers || [];
  const top12Delivery = suppliers.slice(0, 12).map((s: any) => ({
    name: s.supplier_code,
    on_time: s.on_time_deliveries,
    delayed: s.delayed_deliveries,
    rejected: s.rejected_deliveries,
  }));

  const scatterData = suppliers.map((s: any) => ({
    name: s.name,
    quality: s.quality_score,
    reliability: s.reliability_score,
    qty: s.available_quantity_tonnes,
    risk: s.risk_classification,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Intelligent Supplier Reliability & Risk Prediction"
        badge="Flagship Feature 2 · RandomForestClassifier"
        description="Evaluate supplier consistency, moisture quality, and delivery risk beyond lowest-price selection"
        actions={
          <button
            onClick={() => exportToCsv('biochain_supplier_reliability.csv', suppliers)}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Rankings CSV
          </button>
        }
      />

      {data?.model_info && (
        <DemoBanner
          text={`${data.model_info.disclaimer} Model: ${data.model_info.algorithm} (Synthetic Test Accuracy: ${(
            data.model_info.synthetic_test_accuracy * 100
          ).toFixed(1)}%).`}
        />
      )}

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419]">Supplier Risk Distribution</h3>
          <p className="text-xs text-slate-500 mb-3">50 synthetic suppliers across 3 ML risk classes</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.risk_distribution}
                  dataKey="count"
                  nameKey="category"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {data.risk_distribution.map((entry: any) => (
                    <Cell key={entry.category} fill={RISK_COLORS[entry.category] || '#64748b'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419]">Quality vs Reliability Comparison</h3>
          <p className="text-xs text-slate-500 mb-3">Quality score vs transparent reliability score</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis type="number" dataKey="quality" name="Quality" domain={[45, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="number" dataKey="reliability" name="Reliability" domain={[35, 100]} tick={{ fontSize: 11 }} />
                <ZAxis type="number" dataKey="qty" range={[40, 180]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Suppliers" data={scatterData}>
                  {scatterData.map((entry: any, idx: number) => (
                    <Cell key={idx} fill={RISK_COLORS[entry.risk] || '#113826'} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419]">Delivery Performance (Top Ranked)</h3>
          <p className="text-xs text-slate-500 mb-3">On-time, delayed, and rejected historical deliveries</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top12Delivery}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="on_time" name="On-Time" stackId="d" fill="#113826" />
                <Bar dataKey="delayed" name="Delayed" stackId="d" fill="#d97706" />
                <Bar dataKey="rejected" name="Rejected" stackId="d" fill="#e11d48" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* High Risk Alerts & Alternative Recommendations */}
      {data.high_risk_alerts?.length > 0 && (
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-700" />
            <h3 className="text-sm font-bold text-[#112419]">
              High-Risk & Unavailable Supplier Alerts ({data.high_risk_alerts.length})
            </h3>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.high_risk_alerts.slice(0, 6).map((item: any) => (
              <div key={item.supplier.supplier_code} className="p-3.5 rounded-xl bg-rose-50/40 border border-rose-200/80 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#112419] truncate">{item.supplier.name}</strong>
                  <RiskBadge risk={item.supplier.risk_classification} />
                </div>
                <div className="text-[11px] text-slate-600">
                  {item.supplier.village_name} · Reliability {item.supplier.reliability_score}/100 · Price{' '}
                  {formatINR(item.supplier.price_per_tonne_inr)}/t
                </div>
                <div className="text-[11px] text-rose-800">{item.supplier.risk_reasons.join(' · ')}</div>
                {item.alternatives?.length > 0 && (
                  <div className="pt-2 border-t border-rose-200/60 space-y-1">
                    <div className="text-[11px] font-semibold text-[#113826] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> Recommended Alternatives:
                    </div>
                    {item.alternatives.map((alt: any) => (
                      <div key={alt.supplier_code} className="text-[11px] text-slate-700">
                        • <strong>{alt.name}</strong> ({alt.reliability_score}/100): {alt.recommendation_reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Supplier Rankings Table */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-sm font-bold text-[#112419]">
            Supplier Reliability Rankings ({suppliers.length} Shown)
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="rounded-lg border border-[#dce1d6] px-3 py-1.5 text-xs bg-[#f9faf7]"
            >
              <option value="All">All Risk Tiers</option>
              <option value="Highly Reliable">Highly Reliable</option>
              <option value="Moderately Reliable">Moderately Reliable</option>
              <option value="High Risk">High Risk</option>
            </select>
            <select
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="rounded-lg border border-[#dce1d6] px-3 py-1.5 text-xs bg-[#f9faf7]"
            >
              <option value="All">All Crops</option>
              <option value="Paddy Straw">Paddy Straw</option>
              <option value="Wheat Straw">Wheat Straw</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#f6f7f4] text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">Rank / Supplier</th>
                <th className="px-3 py-2.5">Village</th>
                <th className="px-3 py-2.5">Crop</th>
                <th className="px-3 py-2.5 text-right">Stock</th>
                <th className="px-3 py-2.5 text-right">Price/t</th>
                <th className="px-3 py-2.5 text-right">Reliability</th>
                <th className="px-3 py-2.5 text-right">Quality</th>
                <th className="px-3 py-2.5 text-right">On-Time</th>
                <th className="px-3 py-2.5 text-right">Moisture</th>
                <th className="px-3 py-2.5">Risk Class</th>
                <th className="px-3 py-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {suppliers.map((s: any, idx: number) => (
                <tr key={s.supplier_code} className="hover:bg-[#fafbf9]">
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-[#112419]">
                      #{idx + 1} {s.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {s.supplier_code} · {s.distance_to_plant_km} km
                    </div>
                  </td>
                  <td className="px-3 py-2.5">{s.village_name}</td>
                  <td className="px-3 py-2.5">{s.biomass_type}</td>
                  <td className="px-3 py-2.5 text-right font-medium">{s.available_quantity_tonnes} t</td>
                  <td className="px-3 py-2.5 text-right">{formatINR(s.price_per_tonne_inr)}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-[#113826]">
                    {s.reliability_score}/100
                  </td>
                  <td className="px-3 py-2.5 text-right">{s.quality_score}/100</td>
                  <td className="px-3 py-2.5 text-right">
                    {s.on_time_deliveries}/{s.historical_deliveries}
                  </td>
                  <td className="px-3 py-2.5 text-right">{s.avg_moisture_pct}%</td>
                  <td className="px-3 py-2.5">
                    <RiskBadge risk={s.risk_classification} />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <button
                      disabled={togglingCode === s.supplier_code}
                      onClick={() => handleToggle(s.supplier_code, s.is_available)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        s.is_available
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      {s.is_available ? 'Active' : 'Offline'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
