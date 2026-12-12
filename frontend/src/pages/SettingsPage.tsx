import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Save, Settings as SettingsIcon } from 'lucide-react';
import { DemoBanner, LoadingPanel, PageHeader } from '../components/ui/SharedUI';
import { api } from '../services/api';

export function SettingsPage() {
  const [form, setForm] = useState<any>(null);
  const [plant, setPlant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getSettings();
      setForm(res.settings);
      setPlant(res.plant);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await api.updateSettings(form);
      setForm(res.settings);
      setPlant(res.plant);
      setMessage('Configuration saved to database. All optimization & simulation modules updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    setSaving(true);
    setMessage('');
    try {
      await api.resetDemo();
      await load();
      setMessage('Demonstration dataset restored to original baseline (100t demand, 50 suppliers, 7 inventory batches).');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <LoadingPanel label="Loading plant configuration..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform & CBG Plant Settings"
        badge={plant?.plant_code}
        description="Configure plant daily demand, storage limits, transport rates, quality gates, or reset the synthetic demo database"
        actions={
          <button
            onClick={handleResetDemo}
            disabled={saving}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demonstration Data
          </button>
        }
      />

      <DemoBanner text={`Active Plant: ${plant.name} (${plant.region}) · Coordinates: ${plant.lat}° N, ${plant.lng}° E`} />

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl border border-[#e3e7de] p-6 shadow-xs space-y-5 max-w-3xl"
      >
        <h2 className="text-sm font-bold text-[#112419] flex items-center gap-2 border-b border-[#ecefe8] pb-3">
          <SettingsIcon className="w-4 h-4 text-[#4b6b3c]" /> Operational & Threshold Parameters
        </h2>

        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              CBG Plant Daily Demand (tonnes/day)
            </label>
            <input
              type="number"
              min={10}
              max={1000}
              value={form.daily_demand_tonnes}
              onChange={(e) => setForm({ ...form, daily_demand_tonnes: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Plant Storage Capacity (tonnes)
            </label>
            <input
              type="number"
              min={200}
              max={10000}
              value={form.storage_capacity_tonnes}
              onChange={(e) => setForm({ ...form, storage_capacity_tonnes: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Default Transport Rate (INR/km)
            </label>
            <input
              type="number"
              min={15}
              max={150}
              value={form.default_transport_rate_inr_per_km}
              onChange={(e) =>
                setForm({ ...form, default_transport_rate_inr_per_km: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Max Procurement Radius (km)
            </label>
            <input
              type="number"
              min={10}
              max={150}
              value={form.max_procurement_radius_km}
              onChange={(e) => setForm({ ...form, max_procurement_radius_km: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Max Acceptable Moisture (%)
            </label>
            <input
              type="number"
              min={10}
              max={30}
              step={0.5}
              value={form.max_acceptable_moisture_pct}
              onChange={(e) => setForm({ ...form, max_acceptable_moisture_pct: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Low-Stock Alert Threshold (tonnes)
            </label>
            <input
              type="number"
              min={50}
              max={1000}
              value={form.low_stock_threshold_tonnes}
              onChange={(e) => setForm({ ...form, low_stock_threshold_tonnes: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Min Quality Score Threshold (/100)
            </label>
            <input
              type="number"
              min={40}
              max={95}
              value={form.min_acceptable_quality_score}
              onChange={(e) => setForm({ ...form, min_acceptable_quality_score: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Min Reliability Score Threshold (/100)
            </label>
            <input
              type="number"
              min={40}
              max={95}
              value={form.min_acceptable_reliability_score}
              onChange={(e) =>
                setForm({ ...form, min_acceptable_reliability_score: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#113826] text-white text-xs font-bold hover:bg-[#184b33] flex items-center gap-2"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
