import React, { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from 'react-leaflet';
import { Building2 } from 'lucide-react';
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
import { DemoBanner, LoadingPanel, PageHeader } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { formatINR, formatNumber } from '../utils/formatters';

const CLUSTER_COLORS = ['#113826', '#2563eb', '#7c3aed', '#d97706', '#0d9488', '#e11d48'];

export function AggregationCentresPage() {
  const [numCentres, setNumCentres] = useState(3);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const runAnalysis = async (k = numCentres) => {
    setLoading(true);
    try {
      const res = await api.recommendAggregation(k);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis(numCentres);
  }, [numCentres]);

  if (loading && !data) return <LoadingPanel label="Clustering 50 suppliers with K-Means location-allocation..." />;

  const rec = data.recommended_configuration;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aggregation Centre Recommendation"
        badge="K-Means Clustering vs Physical Facilities"
        description="Compare the 3 existing physical collection depots against biomass-weighted K-Means hub configurations"
        actions={
          <div className="flex items-center gap-2 bg-white border border-[#e3e7de] rounded-lg px-3 py-1.5">
            <span className="text-xs font-semibold text-slate-600">Compare Centres (k):</span>
            {[2, 3, 4, 5].map((k) => (
              <button
                key={k}
                onClick={() => setNumCentres(k)}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                  numCentres === k ? 'bg-[#113826] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        }
      />

      <DemoBanner text="Existing Physical Facilities (AC-01, AC-02, AC-03) are clearly separated from Recommended K-Means Cluster Hubs (simulated optimal centroids)." />

      {/* Summary comparison */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#e3e7de] p-4">
          <div className="text-xs text-slate-500">Existing Facilities (3 Hubs)</div>
          <div className="mt-1 text-xl font-bold text-[#112419]">
            {formatINR(data.existing_summary.total_estimated_cost_inr)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Avg supplier dist: {data.existing_summary.weighted_avg_supplier_distance_km} km
          </div>
        </div>
        <div className="bg-[#113826] text-white rounded-xl p-4">
          <div className="text-xs text-[#a3e635]">Recommended ({numCentres} K-Means Hubs)</div>
          <div className="mt-1 text-xl font-bold">
            {formatINR(rec.summary.total_estimated_cost_inr)}
          </div>
          <div className="text-xs text-emerald-100/80 mt-0.5">
            Avg supplier dist: {rec.summary.weighted_avg_supplier_distance_km} km
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#e3e7de] p-4">
          <div className="text-xs text-slate-500">Total Regional Collection</div>
          <div className="mt-1 text-xl font-bold text-[#112419]">
            {formatNumber(rec.summary.total_collection_tonnes)} t
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Across active catchment suppliers</div>
        </div>
        <div className="bg-white rounded-xl border border-[#e3e7de] p-4">
          <div className="text-xs text-slate-500">Avg Hub-to-Plant Distance</div>
          <div className="mt-1 text-xl font-bold text-[#4b6b3c]">
            {rec.summary.avg_distance_to_plant_km} km
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Bulk trailer transfer distance</div>
        </div>
      </div>

      {/* Map + k comparison chart */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#112419]">Cluster Allocation Map</span>
            <div className="flex items-center gap-3 text-slate-600">
              <span>Blue Ring: Existing Facility</span>
              <span>Solid Star/Pin: Recommended K-Means Hub</span>
            </div>
          </div>
          <div className="h-[380px] rounded-xl overflow-hidden border border-[#dce1d6]">
            <MapContainer center={[29.6857, 76.95]} zoom={10} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {/* Recommended clusters */}
              {rec.recommended_centres.map((hub: any, cIdx: number) => {
                const color = CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length];
                return (
                  <React.Fragment key={hub.centre_code}>
                    {hub.assigned_suppliers.map((s: any) => (
                      <React.Fragment key={s.supplier_code}>
                        <Polyline
                          positions={[
                            [s.lat, s.lng],
                            [hub.lat, hub.lng],
                          ]}
                          pathOptions={{ color, weight: 1, opacity: 0.45 }}
                        />
                        <CircleMarker
                          center={[s.lat, s.lng]}
                          radius={4.5}
                          pathOptions={{ color: '#fff', fillColor: color, fillOpacity: 0.85, weight: 1 }}
                        >
                          <Popup>
                            <div className="text-xs">
                              <strong>{s.name}</strong> ({s.available_quantity_tonnes} t)
                              <br />
                              Assigned to {hub.centre_code} ({s.distance_to_centre_km} km)
                            </div>
                          </Popup>
                        </CircleMarker>
                      </React.Fragment>
                    ))}
                    <CircleMarker
                      center={[hub.lat, hub.lng]}
                      radius={11}
                      pathOptions={{ color: '#a3e635', fillColor: color, fillOpacity: 1, weight: 3 }}
                    >
                      <Popup>
                        <div className="text-xs space-y-1">
                          <div className="font-bold">{hub.name}</div>
                          <div>Type: {hub.facility_type}</div>
                          <div>Collection: {hub.estimated_collection_tonnes} t</div>
                          <div>Suppliers: {hub.assigned_suppliers_count}</div>
                        </div>
                      </Popup>
                    </CircleMarker>
                  </React.Fragment>
                );
              })}
              {/* Existing Physical Facilities */}
              {data.existing_centres.map((ex: any) => (
                <CircleMarker
                  key={ex.centre_code}
                  center={[ex.lat, ex.lng]}
                  radius={9}
                  pathOptions={{ color: '#2563eb', fillColor: '#ffffff', fillOpacity: 0.9, weight: 3 }}
                >
                  <Popup>
                    <div className="text-xs space-y-1">
                      <div className="font-bold text-blue-700">{ex.name}</div>
                      <div>{ex.facility_type}</div>
                      <div>Capacity: {ex.storage_capacity_tonnes} t (Util: {ex.storage_utilization_pct}%)</div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419] mb-1">
            Configuration Comparison (k = 2 to 5 Centres)
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Average farmer-to-hub distance vs total collection & haulage cost
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.k_comparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="num_centres" tickFormatter={(v) => `${v} Hubs`} tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar yAxisId="left" dataKey="total_estimated_cost_inr" name="Est. Cost (INR)" fill="#113826" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="avg_supplier_distance_km" name="Avg Supplier Dist (km)" fill="#84cc16" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tables: Existing vs Recommended */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#112419] flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" /> Existing Physical Aggregation Centres (3)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#f6f7f4] text-slate-600 text-[11px] uppercase">
                <tr>
                  <th className="px-2.5 py-2">Facility</th>
                  <th className="px-2.5 py-2 text-right">Suppliers</th>
                  <th className="px-2.5 py-2 text-right">Volume</th>
                  <th className="px-2.5 py-2 text-right">Util %</th>
                  <th className="px-2.5 py-2 text-right">Avg Dist</th>
                  <th className="px-2.5 py-2 text-right">Est Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.existing_centres.map((c: any) => (
                  <tr key={c.centre_code}>
                    <td className="px-2.5 py-2 font-semibold text-[#112419]">
                      {c.name}
                      <div className="text-[10px] font-normal text-slate-400">
                        {c.centre_code} · {c.distance_to_plant_km} km to plant
                      </div>
                    </td>
                    <td className="px-2.5 py-2 text-right">{c.assigned_suppliers_count}</td>
                    <td className="px-2.5 py-2 text-right">{c.estimated_collection_tonnes} t</td>
                    <td className="px-2.5 py-2 text-right">
                      <span className={c.storage_utilization_pct > 100 ? 'text-rose-700 font-bold' : ''}>
                        {c.storage_utilization_pct}%
                      </span>
                    </td>
                    <td className="px-2.5 py-2 text-right">{c.avg_supplier_distance_km} km</td>
                    <td className="px-2.5 py-2 text-right font-medium">
                      {formatINR(c.estimated_collection_cost_inr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#112419] flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#4b6b3c]" /> Recommended K-Means Hubs ({numCentres})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#f6f7f4] text-slate-600 text-[11px] uppercase">
                <tr>
                  <th className="px-2.5 py-2">Cluster Hub</th>
                  <th className="px-2.5 py-2 text-right">Suppliers</th>
                  <th className="px-2.5 py-2 text-right">Volume</th>
                  <th className="px-2.5 py-2 text-right">Util %</th>
                  <th className="px-2.5 py-2 text-right">Avg Dist</th>
                  <th className="px-2.5 py-2 text-right">Est Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rec.recommended_centres.map((c: any) => (
                  <tr key={c.centre_code}>
                    <td className="px-2.5 py-2 font-semibold text-[#112419]">
                      {c.name}
                      <div className="text-[10px] font-normal text-slate-400">
                        {c.centre_code} · {c.distance_to_plant_km} km to plant
                      </div>
                    </td>
                    <td className="px-2.5 py-2 text-right">{c.assigned_suppliers_count}</td>
                    <td className="px-2.5 py-2 text-right">{c.estimated_collection_tonnes} t</td>
                    <td className="px-2.5 py-2 text-right">{c.storage_utilization_pct}%</td>
                    <td className="px-2.5 py-2 text-right">{c.avg_supplier_distance_km} km</td>
                    <td className="px-2.5 py-2 text-right font-medium">
                      {formatINR(c.estimated_collection_cost_inr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
