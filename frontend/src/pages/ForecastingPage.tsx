import React, { useEffect, useState } from 'react';
import { Calculator, Cpu, Download, Sprout, TrendingDown, TrendingUp } from 'lucide-react';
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
import { DemoBanner, LoadingPanel, PageHeader } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { exportToCsv, formatNumber } from '../utils/formatters';

export function ForecastingPage() {
  const [villages, setVillages] = useState<any[]>([]);
  const [harvestPeriods, setHarvestPeriods] = useState<string[]>([]);
  const [form, setForm] = useState({
    village_name: 'Gharaunda',
    crop_type: 'Paddy Straw',
    cultivated_area: 860,
    area_unit: 'hectares',
    expected_yield_t_per_ha: 6.2,
    residue_to_product_ratio: 1.5,
    recoverable_pct: 72,
    harvesting_period: 'Kharif Peak (Oct-Nov)',
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const runPrediction = async (payload = form) => {
    setRunning(true);
    try {
      const res = await api.predictBiomass(payload);
      setResult(res);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const meta = await api.getForecastingVillages();
        setVillages(meta.villages);
        setHarvestPeriods(meta.harvest_periods);
        await runPrediction(form);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleVillageChange = (vName: string) => {
    const found = villages.find((v) => v.name === vName);
    const updated = found
      ? {
          ...form,
          village_name: found.name,
          crop_type: found.primary_crop,
          cultivated_area:
            form.area_unit === 'acres'
              ? Math.round(found.cultivated_area_ha / 0.404686)
              : found.cultivated_area_ha,
          expected_yield_t_per_ha: found.expected_yield_t_per_ha,
          residue_to_product_ratio: found.residue_to_product_ratio,
          recoverable_pct: found.recoverable_pct,
        }
      : { ...form, village_name: vName };
    setForm(updated);
    runPrediction(updated);
  };

  const handleUnitToggle = (unit: 'hectares' | 'acres') => {
    if (unit === form.area_unit) return;
    const converted =
      unit === 'acres'
        ? Math.round(form.cultivated_area / 0.404686)
        : Math.round(form.cultivated_area * 0.404686);
    const updated = { ...form, area_unit: unit, cultivated_area: converted };
    setForm(updated);
    runPrediction(updated);
  };

  if (loading && !result) return <LoadingPanel label="Training & loading Crop Residue Prediction Engine..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Crop Residue Prediction Engine"
        badge="Flagship Feature 1 · Random Forest"
        description="Predict seasonal and operational agricultural biomass availability at village and regional levels"
        actions={
          result && (
            <button
              onClick={() => exportToCsv('biochain_village_residue_forecast.csv', result.village_predictions)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Village Forecast CSV
            </button>
          )
        }
      />

      {result && <DemoBanner text={result.model_metrics.disclaimer} />}

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Interactive Input Controls */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runPrediction();
          }}
          className="lg:col-span-4 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#ecefe8] pb-3">
            <h2 className="text-sm font-bold text-[#112419] flex items-center gap-2">
              <Sprout className="w-4 h-4 text-[#4b6b3c]" /> Agronomic Parameters
            </h2>
            <span className="text-[11px] font-medium text-slate-500">Live Recalculation</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Village</label>
            <select
              value={form.village_name}
              onChange={(e) => handleVillageChange(e.target.value)}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
            >
              {villages.map((v) => (
                <option key={v.village_code} value={v.name}>
                  {v.name} ({v.district} · {v.distance_to_plant_km} km)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Crop Type</label>
              <select
                value={form.crop_type}
                onChange={(e) => {
                  const crop = e.target.value;
                  const rpr = crop === 'Paddy Straw' ? 1.5 : 1.3;
                  setForm({ ...form, crop_type: crop, residue_to_product_ratio: rpr });
                }}
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
              >
                <option value="Paddy Straw">Paddy Straw</option>
                <option value="Wheat Straw">Wheat Straw</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Area Unit</label>
              <div className="grid grid-cols-2 rounded-lg border border-[#dce1d6] overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => handleUnitToggle('hectares')}
                  className={`py-2 font-medium ${
                    form.area_unit === 'hectares' ? 'bg-[#113826] text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  Hectares
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitToggle('acres')}
                  className={`py-2 font-medium ${
                    form.area_unit === 'acres' ? 'bg-[#113826] text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  Acres
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Cultivated Area ({form.area_unit}):{' '}
              <strong className="text-[#113826]">{form.cultivated_area}</strong>
            </label>
            <input
              type="number"
              min={10}
              max={20000}
              step={10}
              value={form.cultivated_area}
              onChange={(e) => setForm({ ...form, cultivated_area: Math.max(1, Number(e.target.value)) })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Crop Yield (t/ha)
              </label>
              <input
                type="number"
                min={1}
                max={15}
                step={0.1}
                value={form.expected_yield_t_per_ha}
                onChange={(e) =>
                  setForm({ ...form, expected_yield_t_per_ha: Math.max(0.5, Number(e.target.value)) })
                }
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Residue Ratio (RPR)
              </label>
              <input
                type="number"
                min={0.5}
                max={3}
                step={0.05}
                value={form.residue_to_product_ratio}
                onChange={(e) =>
                  setForm({ ...form, residue_to_product_ratio: Math.max(0.2, Number(e.target.value)) })
                }
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Recoverable Residue Percentage:{' '}
              <strong className="text-[#113826]">{form.recoverable_pct}%</strong>
            </label>
            <input
              type="range"
              min={35}
              max={90}
              step={1}
              value={form.recoverable_pct}
              onChange={(e) => setForm({ ...form, recoverable_pct: Number(e.target.value) })}
              className="w-full accent-[#113826]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Harvesting Period
            </label>
            <select
              value={form.harvesting_period}
              onChange={(e) => setForm({ ...form, harvesting_period: e.target.value })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
            >
              {harvestPeriods.map((hp) => (
                <option key={hp} value={hp}>
                  {hp}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full py-2.5 rounded-xl bg-[#113826] text-white text-xs font-bold hover:bg-[#184b33] transition-colors disabled:opacity-60"
          >
            {running ? 'Generating Prediction...' : 'Generate New Biomass Prediction'}
          </button>
        </form>

        {/* Results Panel */}
        {result && (
          <div className="lg:col-span-8 space-y-5">
            {/* Top Output Cards */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="bg-[#113826] text-white rounded-xl p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#a3e635] font-semibold">
                  <span>ML Random Forest Prediction</span>
                  <Cpu className="w-4 h-4" />
                </div>
                <div className="text-3xl font-extrabold">
                  {formatNumber(result.predicted_biomass_tonnes)} t
                </div>
                <div className="text-[11px] text-emerald-100/80">
                  Seasonal collectible residue for {result.inputs_normalized.village_name}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#e3e7de] p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#4b6b3c] font-semibold">
                  <span>Transparent Formula Baseline</span>
                  <Calculator className="w-4 h-4" />
                </div>
                <div className="text-3xl font-extrabold text-[#112419]">
                  {formatNumber(result.baseline_formula_tonnes)} t
                </div>
                <div className="text-[11px] text-slate-500">{result.formula_expression}</div>
              </div>

              <div className="bg-white rounded-xl border border-[#e3e7de] p-5 space-y-1.5">
                <div className="text-xs text-slate-500 font-semibold">
                  Immediate 2-Week Procurement Window
                </div>
                <div className="text-3xl font-extrabold text-[#4b6b3c]">
                  {formatNumber(result.immediate_procurement_window_tonnes)} t
                </div>
                <div className="text-[11px] text-slate-500">
                  Synthetic Model R²: {result.model_metrics.r2_score} · MAE: {result.model_metrics.mae_tonnes} t
                </div>
              </div>
            </div>

            {/* Historical vs Predicted Monthly Chart */}
            <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#112419]">
                    Simulated Historical vs Predicted Monthly Biomass Availability
                  </h3>
                  <p className="text-xs text-slate-500">
                    Regional seasonal curve distinguishing synthetic historical baseline from ML simulated forecast
                  </p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.monthly_forecast}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="predicted_tonnes"
                      name="ML Predicted (Simulated)"
                      stroke="#113826"
                      fill="#84cc16"
                      fillOpacity={0.32}
                    />
                    <Line
                      type="monotone"
                      dataKey="historical_tonnes"
                      name="Synthetic Historical"
                      stroke="#64748b"
                      strokeDasharray="4 4"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Weekly + Crop Breakdown */}
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
                <h3 className="text-sm font-bold text-[#112419] mb-1">8-Week Harvesting Trend</h3>
                <p className="text-xs text-slate-500 mb-3">Selected village weekly collectible volume</p>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={result.weekly_forecast}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                      <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line type="monotone" dataKey="predicted_tonnes" name="ML Predicted (t)" stroke="#113826" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="baseline_tonnes" name="Formula Baseline (t)" stroke="#84cc16" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
                <h3 className="text-sm font-bold text-[#112419] mb-1">Crop-Wise Residue Generation</h3>
                <p className="text-xs text-slate-500 mb-3">Regional seasonal split across 20 villages</p>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={result.crop_breakdown}
                        dataKey="predicted_tonnes"
                        nameKey="crop"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={4}
                      >
                        <Cell fill="#113826" />
                        <Cell fill="#84cc16" />
                      </Pie>
                      <Tooltip formatter={(v: any) => `${formatNumber(Number(v))} tonnes`} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Village-wise potential + High/Low identification */}
      {result && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#112419] mb-1">Village-Wise Biomass Potential (20 Villages)</h3>
            <p className="text-xs text-slate-500 mb-3">
              Selected village ({result.inputs_normalized.village_name}) dynamically reflects your updated parameters
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.village_predictions} margin={{ bottom: 28 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                  <XAxis dataKey="village_name" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="predicted_seasonal_tonnes" name="Predicted Seasonal Biomass (t)">
                    {result.village_predictions.map((entry: any) => (
                      <Cell
                        key={entry.village_code}
                        fill={entry.is_selected ? '#84cc16' : '#113826'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 grid gap-4">
            <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#113826] flex items-center gap-1.5 mb-2.5">
                <TrendingUp className="w-4 h-4 text-emerald-600" /> Top High-Potential Villages
              </h4>
              <div className="space-y-1.5">
                {result.high_potential_villages.map((v: any) => (
                  <div key={v.village_code} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                    <span className="font-medium text-[#112419]">
                      {v.village_name} <span className="text-slate-400">({v.primary_crop})</span>
                    </span>
                    <span className="font-bold text-emerald-700">
                      {formatNumber(v.predicted_seasonal_tonnes)} t
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1.5 mb-2.5">
                <TrendingDown className="w-4 h-4" /> Low-Availability Villages
              </h4>
              <div className="space-y-1.5">
                {result.low_availability_villages.map((v: any) => (
                  <div key={v.village_code} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                    <span className="font-medium text-[#112419]">
                      {v.village_name} <span className="text-slate-400">({v.distance_to_plant_km} km)</span>
                    </span>
                    <span className="font-bold text-rose-700">
                      {formatNumber(v.predicted_seasonal_tonnes)} t
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
