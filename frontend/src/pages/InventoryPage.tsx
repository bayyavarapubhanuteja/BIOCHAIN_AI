import React, { useEffect, useState } from 'react';
import { AlertTriangle, Boxes, Download, Plus, QrCode, ShieldCheck } from 'lucide-react';
import { KpiCard, LoadingPanel, PageHeader, QualityBadge } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { exportToCsv, formatNumber } from '../utils/formatters';

export function InventoryPage() {
  const [data, setData] = useState<any>(null);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [qrModal, setQrModal] = useState<any>(null);
  const [inspectBatch, setInspectBatch] = useState<any>(null);
  const [newBatch, setNewBatch] = useState({
    supplier_code: 'SUP-001',
    biomass_type: 'Paddy Straw',
    quantity_tonnes: 20,
    storage_zone: 'Yard A – Covered Shed',
    moisture_pct: 13.5,
    contamination_pct: 1.5,
    notes: '',
  });
  const [errorMsg, setErrorMsg] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [invRes, supRes] = await Promise.all([api.getInventory(), api.getSuppliers()]);
      setData(invRes);
      setSuppliers(supRes.suppliers);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.createInventoryBatch(newBatch);
      setShowAdd(false);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleAdjustStock = async (batchCode: string, delta: number) => {
    setErrorMsg('');
    try {
      await api.updateInventoryBatch(batchCode, { quantity_delta_tonnes: delta });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectBatch) return;
    await api.updateInventoryBatch(inspectBatch.batch_code, {
      moisture_pct: Number(inspectBatch.moisture_pct),
      contamination_pct: Number(inspectBatch.contamination_pct),
      quality_status: inspectBatch.quality_status,
      notes: inspectBatch.notes,
    });
    setInspectBatch(null);
    await loadAll();
  };

  const openQr = async (batchCode: string) => {
    const res = await api.getBatchQr(batchCode);
    setQrModal(res);
  };

  if (loading && !data) return <LoadingPanel label="Loading persistent yard inventory and quality records..." />;

  const { summary, batches, ageing_alerts } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quality & Inventory Management"
        badge="Persistent DB + QR Traceability"
        description="Track yard biomass batches, moisture & contamination inspections, stock ageing, and batch-level QR traceability"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportToCsv('biochain_inventory_batches.csv', batches)}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#113826] text-white hover:bg-[#184b33] flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Record Incoming Biomass
            </button>
          </div>
        }
      />

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">{errorMsg}</div>
      )}

      {summary.is_low_stock && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            <strong>Low-Stock Alert:</strong> Usable inventory ({summary.usable_inventory_tonnes} t) is below
            configured safety threshold ({summary.low_stock_threshold_tonnes} t).
          </span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Yard Inventory"
          value={`${formatNumber(summary.total_inventory_tonnes)} t`}
          subtitle={`${summary.utilization_pct}% of ${summary.storage_capacity_tonnes} t capacity`}
          icon={<Boxes className="w-5 h-5" />}
        />
        <KpiCard
          title="Usable Approved/Cond."
          value={`${formatNumber(summary.usable_inventory_tonnes)} t`}
          subtitle={`Rejected quarantine: ${summary.rejected_inventory_tonnes} t`}
          icon={<ShieldCheck className="w-5 h-5" />}
          accent="olive"
        />
        <KpiCard
          title="Weighted Avg Moisture"
          value={`${summary.avg_moisture_pct}%`}
          subtitle="Target digester feed ≤ 18.0%"
          icon={<Boxes className="w-5 h-5" />}
          accent={summary.avg_moisture_pct > 18 ? 'rose' : 'forest'}
        />
        <KpiCard
          title="Ageing / Quality Flags"
          value={`${ageing_alerts.length} Batches`}
          subtitle="Age ≥ 14 days or non-Approved status"
          icon={<AlertTriangle className="w-5 h-5" />}
          accent="amber"
        />
      </div>

      {/* Add Incoming Biomass Form */}
      {showAdd && (
        <form
          onSubmit={handleCreateBatch}
          className="bg-white rounded-xl border border-[#cddbc0] p-5 shadow-xs space-y-4"
        >
          <h3 className="text-sm font-bold text-[#112419]">Record Incoming Biomass Delivery</h3>
          <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier</label>
              <select
                value={newBatch.supplier_code}
                onChange={(e) => setNewBatch({ ...newBatch, supplier_code: e.target.value })}
                className="w-full rounded-lg border border-[#dce1d6] px-2.5 py-2 text-xs bg-[#f9faf7]"
              >
                {suppliers.map((s) => (
                  <option key={s.supplier_code} value={s.supplier_code}>
                    {s.supplier_code} – {s.name} ({s.village_name})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Crop Type</label>
              <select
                value={newBatch.biomass_type}
                onChange={(e) => setNewBatch({ ...newBatch, biomass_type: e.target.value })}
                className="w-full rounded-lg border border-[#dce1d6] px-2.5 py-2 text-xs bg-[#f9faf7]"
              >
                <option value="Paddy Straw">Paddy Straw</option>
                <option value="Wheat Straw">Wheat Straw</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity (t)</label>
              <input
                type="number"
                min={1}
                step={0.5}
                value={newBatch.quantity_tonnes}
                onChange={(e) => setNewBatch({ ...newBatch, quantity_tonnes: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#dce1d6] px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Moisture (%)</label>
              <input
                type="number"
                min={5}
                max={40}
                step={0.1}
                value={newBatch.moisture_pct}
                onChange={(e) => setNewBatch({ ...newBatch, moisture_pct: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#dce1d6] px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Contamination (%)</label>
              <input
                type="number"
                min={0}
                max={25}
                step={0.1}
                value={newBatch.contamination_pct}
                onChange={(e) => setNewBatch({ ...newBatch, contamination_pct: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#dce1d6] px-2.5 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={newBatch.storage_zone}
              onChange={(e) => setNewBatch({ ...newBatch, storage_zone: e.target.value })}
              className="rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
            >
              <option value="Yard A – Covered Shed">Yard A – Covered Shed</option>
              <option value="Yard B – Bale Silo">Yard B – Bale Silo</option>
              <option value="Yard C – Open Stack">Yard C – Open Stack</option>
              <option value="Quarantine Bay D">Quarantine Bay D</option>
            </select>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-lg text-xs text-slate-600 border border-[#dce1d6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#113826] text-white hover:bg-[#184b33]"
              >
                Save Batch to Database
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Inventory Table */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#112419]">Stored Biomass Batches</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#f6f7f4] text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">Batch ID</th>
                <th className="px-3 py-2.5">Supplier</th>
                <th className="px-3 py-2.5">Crop</th>
                <th className="px-3 py-2.5">Zone</th>
                <th className="px-3 py-2.5 text-right">Stock</th>
                <th className="px-3 py-2.5 text-right">Moisture</th>
                <th className="px-3 py-2.5 text-right">Contam.</th>
                <th className="px-3 py-2.5 text-right">Age</th>
                <th className="px-3 py-2.5">Quality</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b: any) => (
                <tr key={b.batch_code} className="hover:bg-[#fafbf9]">
                  <td className="px-3 py-2.5 font-bold text-[#113826]">{b.batch_code}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-[#112419]">{b.supplier_name}</div>
                    <div className="text-[10px] text-slate-400">{b.supplier_code}</div>
                  </td>
                  <td className="px-3 py-2.5">{b.biomass_type}</td>
                  <td className="px-3 py-2.5">{b.storage_zone}</td>
                  <td className="px-3 py-2.5 text-right font-bold">{b.quantity_tonnes} t</td>
                  <td className="px-3 py-2.5 text-right">{b.moisture_pct}%</td>
                  <td className="px-3 py-2.5 text-right">{b.contamination_pct}%</td>
                  <td className="px-3 py-2.5 text-right">
                    <span className={b.age_days >= 14 ? 'text-amber-700 font-bold' : ''}>
                      {b.age_days} d
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <QualityBadge status={b.quality_status} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => handleAdjustStock(b.batch_code, 5)}
                        title="Add 5t incoming"
                        className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold hover:bg-emerald-100"
                      >
                        +5t
                      </button>
                      <button
                        onClick={() => handleAdjustStock(b.batch_code, -5)}
                        title="Consume 5t outgoing to digester"
                        className="px-2 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold hover:bg-amber-100"
                      >
                        -5t
                      </button>
                      <button
                        onClick={() => setInspectBatch({ ...b })}
                        className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200"
                      >
                        Inspect
                      </button>
                      <button
                        onClick={() => openQr(b.batch_code)}
                        title="Generate QR Traceability Label"
                        className="p-1.5 rounded bg-[#113826] text-[#a3e635] hover:bg-[#184b33]"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspection Modal */}
      {inspectBatch && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveInspection}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-[#e3e7de]"
          >
            <h3 className="text-base font-bold text-[#112419]">
              Update Quality Inspection · {inspectBatch.batch_code}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Moisture (%)</label>
                <input
                  type="number"
                  step={0.1}
                  value={inspectBatch.moisture_pct}
                  onChange={(e) => setInspectBatch({ ...inspectBatch, moisture_pct: e.target.value })}
                  className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Contamination (%)</label>
                <input
                  type="number"
                  step={0.1}
                  value={inspectBatch.contamination_pct}
                  onChange={(e) => setInspectBatch({ ...inspectBatch, contamination_pct: e.target.value })}
                  className="w-full rounded-lg border border-[#dce1d6] px-3 py-2"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="block font-semibold text-slate-600 mb-1">Quality Status</label>
              <select
                value={inspectBatch.quality_status}
                onChange={(e) => setInspectBatch({ ...inspectBatch, quality_status: e.target.value })}
                className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 bg-[#f9faf7]"
              >
                <option value="Approved">Approved</option>
                <option value="Conditional">Conditional</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInspectBatch(null)}
                className="px-4 py-2 rounded-lg text-xs border border-[#dce1d6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#113826] text-white"
              >
                Save Inspection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QR Code Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-xl border border-[#e3e7de]">
            <h3 className="text-base font-bold text-[#112419]">
              Batch QR Traceability · {qrModal.batch_code}
            </h3>
            <img
              src={qrModal.qr_data_url}
              alt={`QR code for ${qrModal.batch_code}`}
              className="mx-auto w-44 h-44 border border-[#e3e7de] rounded-xl p-2"
            />
            <div className="text-left bg-[#f6f7f4] rounded-xl p-3 text-[11px] text-slate-600 space-y-1">
              <div>Supplier: <strong>{qrModal.trace_payload.supplier_name}</strong></div>
              <div>Biomass: <strong>{qrModal.trace_payload.biomass_type}</strong> ({qrModal.trace_payload.quantity_tonnes} t)</div>
              <div>Moisture: <strong>{qrModal.trace_payload.moisture_pct}%</strong> · Status: <strong>{qrModal.trace_payload.quality_status}</strong></div>
              <div>Zone: <strong>{qrModal.trace_payload.storage_zone}</strong></div>
            </div>
            <button
              onClick={() => setQrModal(null)}
              className="w-full py-2 rounded-xl bg-[#113826] text-white text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
