import React, { useEffect, useState } from 'react';
import { Circle, CircleMarker, MapContainer, Polyline, Popup, TileLayer } from 'react-leaflet';
import { AlertTriangle, Cpu, Play, RotateCcw, Sparkles, Truck } from 'lucide-react';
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
import { DemoBanner, LoadingPanel, PageHeader, RiskBadge } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { formatINR, formatNumber } from '../utils/formatters';

function interpolateWaypoint(waypoints: any[], progress: number): [number, number] | null {
  if (!waypoints || waypoints.length < 2) return null;
  const totalSegs = waypoints.length - 1;
  const scaled = (progress % 1) * totalSegs;
  const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
  const t = scaled - segIdx;
  const p1 = waypoints[segIdx];
  const p2 = waypoints[segIdx + 1];
  return [p1.lat + (p2.lat - p1.lat) * t, p1.lng + (p2.lng - p1.lng) * t];
}

export function DigitalTwinPage() {
  const [scenarioId, setScenarioId] = useState('baseline');
  const [targetSupplier, setTargetSupplier] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);

  const runSimulation = async (scen = scenarioId, supCode = targetSupplier) => {
    setSimulating(true);
    try {
      const res = await api.simulateDigitalTwin({
        scenario_id: scen,
        target_supplier_code: scen === 'major_supplier_unavailable' && supCode ? supCode : undefined,
      });
      setData(res);
    } finally {
      setLoading(false);
      setSimulating(false);
    }
  };

  useEffect(() => {
    runSimulation('baseline', '');
  }, []);

  // Smooth simulated vehicle animation loop along routes
  useEffect(() => {
    const timer = setInterval(() => {
      setAnimProgress((prev) => (prev + 0.035) % 1);
    }, 900);
    return () => clearInterval(timer);
  }, []);

  const handleSelectScenario = (id: string) => {
    setScenarioId(id);
    runSimulation(id, targetSupplier);
  };

  const handleReset = () => {
    setScenarioId('baseline');
    setTargetSupplier('');
    runSimulation('baseline', '');
  };

  if (loading && !data) return <LoadingPanel label="Initializing Biomass Digital Twin network..." />;

  const comp = data.comparison;
  const net = data.network_map;
  const isModified = scenarioId !== 'baseline';

  const costComparisonChart = [
    {
      metric: 'Procurement',
      Original: comp.original_procurement_cost_inr,
      Simulated: comp.simulated_procurement_cost_inr,
    },
    {
      metric: 'Transport',
      Original: comp.original_transport_cost_inr,
      Simulated: comp.simulated_transport_cost_inr,
    },
    {
      metric: 'Total Cost',
      Original: comp.original_total_cost_inr,
      Simulated: comp.simulated_total_cost_inr,
    },
  ];

  const supplyComparisonChart = [
    { metric: 'Available Supply (t)', Original: comp.original_supply_tonnes, Simulated: comp.simulated_supply_tonnes },
    { metric: 'Plant Demand (t)', Original: comp.original_required_tonnes, Simulated: comp.simulated_required_tonnes },
    { metric: 'Route Distance (km)', Original: comp.original_route_distance_km, Simulated: comp.simulated_route_distance_km },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Biomass Digital Twin – What-If Simulator"
        badge="Flagship Feature 3 · Live Network Simulation"
        description="Stress-test supply shocks, freight surges, supplier failures, and demand spikes across the 50-supplier, 20-village, 3-hub, 10-vehicle network"
        actions={
          <button
            onClick={handleReset}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-[#cdd6c4] text-[#113826] hover:bg-[#edf2e7] flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Simulation
          </button>
        }
      />

      <DemoBanner text={`${data.simulation_disclaimer} Vehicle positions and movements along routes are simulated (not live GPS telemetry).`} />

      {/* 4 Interactive Scenarios + Baseline */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#113826] flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-[#4b6b3c]" /> Select What-If Disruption Scenario
          </div>
          {simulating && <span className="text-xs text-[#4b6b3c] font-semibold">Recalculating twin...</span>}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {data.available_scenarios.map((sc: any) => {
            const active = scenarioId === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => handleSelectScenario(sc.id)}
                className={`text-left p-3 rounded-xl border transition-all ${
                  active
                    ? 'bg-[#113826] text-white border-[#113826] shadow-sm'
                    : 'bg-[#f6f7f4] text-[#112419] border-[#e3e7de] hover:border-[#4b6b3c]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[11px] font-bold ${active ? 'text-[#a3e635]' : 'text-[#4b6b3c]'}`}>
                    {sc.id === 'baseline' ? 'BASELINE' : 'WHAT-IF'}
                  </span>
                  <Play className="w-3 h-3 opacity-75" />
                </div>
                <div className="mt-1 text-xs font-bold leading-snug">{sc.title}</div>
                <p className={`mt-1 text-[10px] leading-snug ${active ? 'text-emerald-100/80' : 'text-slate-500'}`}>
                  {sc.description}
                </p>
              </button>
            );
          })}
        </div>

        {scenarioId === 'major_supplier_unavailable' && (
          <div className="pt-2 border-t border-[#ecefe8] flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-rose-700">Disrupted Supplier:</span>
            <select
              value={targetSupplier || data.disabled_supplier_code || ''}
              onChange={(e) => {
                setTargetSupplier(e.target.value);
                runSimulation('major_supplier_unavailable', e.target.value);
              }}
              className="rounded-lg border border-[#dce1d6] px-3 py-1.5 text-xs bg-[#f9faf7]"
            >
              {net.suppliers.slice(0, 15).map((s: any) => (
                <option key={s.supplier_code} value={s.supplier_code}>
                  {s.supplier_code} – {s.name} ({s.village_name})
                </option>
              ))}
            </select>
            <span className="text-slate-500">
              Currently removed: <strong>{data.disabled_supplier_code}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Before vs After Comparison Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Available Biomass Supply',
            orig: `${formatNumber(comp.original_supply_tonnes)} t`,
            sim: `${formatNumber(comp.simulated_supply_tonnes)} t`,
            delta: comp.simulated_supply_tonnes - comp.original_supply_tonnes,
            unit: 't',
            goodWhenPositive: true,
          },
          {
            label: 'Plant Demand / Shortage',
            orig: `${comp.original_required_tonnes}t (${comp.original_shortage_tonnes}t gap)`,
            sim: `${comp.simulated_required_tonnes}t (${comp.simulated_shortage_tonnes}t gap)`,
            delta: comp.simulated_shortage_tonnes - comp.original_shortage_tonnes,
            unit: 't gap',
            goodWhenPositive: false,
          },
          {
            label: 'Total Expected Cost',
            orig: formatINR(comp.original_total_cost_inr),
            sim: formatINR(comp.simulated_total_cost_inr),
            delta: comp.simulated_total_cost_inr - comp.original_total_cost_inr,
            unit: 'INR',
            goodWhenPositive: false,
          },
          {
            label: 'Fulfilment & Fleet Util',
            orig: `${comp.original_fulfilment_pct}% · ${comp.original_vehicle_utilization_pct}% util`,
            sim: `${comp.simulated_fulfilment_pct}% · ${comp.simulated_vehicle_utilization_pct}% util`,
            delta: comp.simulated_fulfilment_pct - comp.original_fulfilment_pct,
            unit: '%',
            goodWhenPositive: true,
          },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {card.label}
            </div>
            <div className="text-sm font-bold text-[#113826]">{card.sim}</div>
            <div className="text-[11px] text-slate-500">Baseline: {card.orig}</div>
            {isModified && Math.abs(card.delta) > 0.05 && (
              <div
                className={`text-[11px] font-bold ${
                  (card.delta > 0 && card.goodWhenPositive) || (card.delta < 0 && !card.goodWhenPositive)
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}
              >
                {card.delta > 0 ? '+' : ''}
                {card.unit === 'INR' ? formatINR(card.delta) : `${roundVal(card.delta)} ${card.unit}`}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Interactive Digital Twin Network Map */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ecefe8]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#10b981] inline-block" /> Normal Supplier
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#eab308] inline-block" /> Potential Risk
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#e11d48] inline-block" /> Unavailable / Shortage
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#2563eb] inline-block" /> Aggregation Centre (3)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#113826] border border-[#a3e635] inline-block" /> CBG Plant (1)
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[#113826]">
              <Truck className="w-3.5 h-3.5" /> Moving Ring: Simulated Transport Vehicles ({data.revised_routes.vehicles_dispatched} active)
            </span>
          </div>
        </div>

        <div className="h-[480px] rounded-xl overflow-hidden border border-[#dce1d6]">
          <MapContainer center={[net.plant.lat, net.plant.lng]} zoom={10} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Village Shortage Zones */}
            {net.villages.map((v: any) =>
              v.is_shortage_zone ? (
                <Circle
                  key={`dt-zone-${v.village_code}`}
                  center={[v.lat, v.lng]}
                  radius={2100}
                  pathOptions={{ color: '#e11d48', fillColor: '#e11d48', fillOpacity: 0.14, weight: 1, dashArray: '4 4' }}
                >
                  <Popup>
                    <div className="text-xs">
                      <strong className="text-rose-700">Shortage Zone: {v.name}</strong>
                      <div>Simulated Supply: {v.available_biomass_tonnes} t</div>
                    </div>
                  </Popup>
                </Circle>
              ) : null
            )}

            {/* Active Collection Routes */}
            {data.revised_routes.routes.map((r: any) => (
              <Polyline
                key={`dt-route-${r.vehicle_code}`}
                positions={r.waypoints.map((w: any) => [w.lat, w.lng])}
                pathOptions={{ color: '#113826', weight: 2.5, opacity: 0.65, dashArray: '6 4' }}
              />
            ))}

            {/* 50 Suppliers */}
            {net.suppliers.map((s: any) => {
              const colorMap: Record<string, string> = {
                green: '#10b981',
                yellow: '#eab308',
                red: '#e11d48',
              };
              const fill = colorMap[s.marker_color] || '#10b981';
              return (
                <CircleMarker
                  key={`dt-sup-${s.supplier_code}`}
                  center={[s.lat, s.lng]}
                  radius={s.allocated_tonnes > 0 ? 7.5 : 5}
                  pathOptions={{
                    color: s.allocated_tonnes > 0 ? '#113826' : '#ffffff',
                    fillColor: fill,
                    fillOpacity: 0.92,
                    weight: s.allocated_tonnes > 0 ? 2 : 1,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1">
                      <div className="font-bold">{s.name} ({s.supplier_code})</div>
                      <div>Status: <strong>{s.status_label}</strong></div>
                      <div>Village: {s.village_name} · {s.biomass_type}</div>
                      <div>Available: {s.available_quantity_tonnes} t · Allocated: <strong>{s.allocated_tonnes} t</strong></div>
                      <div>Reliability: {s.reliability_score}/100 · Quality: {s.quality_score}/100</div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

            {/* 3 Aggregation Centres */}
            {net.centres.map((c: any) => (
              <CircleMarker
                key={`dt-c-${c.centre_code}`}
                center={[c.lat, c.lng]}
                radius={10}
                pathOptions={{ color: '#ffffff', fillColor: '#2563eb', fillOpacity: 1, weight: 2 }}
              >
                <Popup>
                  <div className="text-xs">
                    <strong className="text-blue-700">{c.name}</strong>
                    <div>Capacity: {c.storage_capacity_tonnes} t</div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

            {/* 1 CBG Plant */}
            <CircleMarker
              center={[net.plant.lat, net.plant.lng]}
              radius={13}
              pathOptions={{ color: '#a3e635', fillColor: '#113826', fillOpacity: 1, weight: 3 }}
            >
              <Popup>
                <div className="text-xs">
                  <strong className="text-[#113826]">{net.plant.name}</strong>
                  <div>Simulated Demand: {net.plant.daily_demand_tonnes} t/day</div>
                  <div>Inventory: {net.plant.current_inventory_tonnes} t</div>
                </div>
              </Popup>
            </CircleMarker>

            {/* 10 Animated Simulated Transport Vehicles */}
            {net.vehicles.map((v: any, idx: number) => {
              const pos = interpolateWaypoint(v.waypoints, animProgress + idx * 0.13);
              const latLng: [number, number] = pos || [v.lat, v.lng];
              return (
                <CircleMarker
                  key={`dt-veh-${v.vehicle_code}`}
                  center={latLng}
                  radius={6}
                  pathOptions={{
                    color: '#0b2418',
                    fillColor: v.load_tonnes > 0 ? '#a3e635' : '#94a3b8',
                    fillOpacity: 1,
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-0.5">
                      <div className="font-bold">{v.vehicle_code} · {v.vehicle_type}</div>
                      <div className="text-[#4b6b3c] font-semibold">Simulated Vehicle Movement</div>
                      <div>Status: {v.status}</div>
                      <div>Load: {v.load_tonnes}/{v.capacity_tonnes} t ({v.utilization_pct}%)</div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>
      </div>

      {/* Before vs After Charts & Revised Plan */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419] mb-1">
            Before vs After Financial Impact (INR)
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Procurement, transport, and total landed costs recalculated by LP & CVRP
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costComparisonChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Original" name="Baseline (Before)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Simulated" name="Scenario (After)" fill="#113826" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#112419] mb-1">
            Before vs After Supply, Demand & Route Distance
          </h3>
          <p className="text-xs text-slate-500 mb-3">Network capacity & logistics response under scenario</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplyComparisonChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecefe8" />
                <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Original" name="Baseline (Before)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Simulated" name="Scenario (After)" fill="#84cc16" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Newly Recommended Suppliers & Revised Procurement Plan */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#112419]">
              Revised Procurement Plan ({data.revised_plan.selected_suppliers_count} Suppliers ·{' '}
              {data.revised_plan.total_allocated_tonnes} t)
            </h3>
            <p className="text-xs text-slate-500">
              Automatically regenerated from the scenario-adjusted supplier pool
            </p>
          </div>
          {data.new_recommendations.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> {data.new_recommendations.length} New Replacement Suppliers Activated
            </span>
          )}
        </div>

        {data.revised_plan.unmet_demand_tonnes > 0 && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Scenario creates a <strong>{data.revised_plan.unmet_demand_tonnes} t</strong> supply gap under
              current quality/reliability thresholds.
            </span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#f6f7f4] text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2">Supplier</th>
                <th className="px-3 py-2">Village</th>
                <th className="px-3 py-2">Crop</th>
                <th className="px-3 py-2 text-right">Allocated</th>
                <th className="px-3 py-2 text-right">Landed/t</th>
                <th className="px-3 py-2 text-right">Reliability</th>
                <th className="px-3 py-2">Risk Tier</th>
                <th className="px-3 py-2 text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.revised_plan.allocations.map((a: any) => {
                const isNew = data.new_recommendations.some((n: any) => n.supplier_code === a.supplier_code);
                return (
                  <tr key={a.supplier_code} className={isNew ? 'bg-emerald-50/40' : ''}>
                    <td className="px-3 py-2 font-semibold text-[#112419]">
                      {a.name}{' '}
                      {isNew && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-[#84cc16] text-[#0b2418] text-[10px] font-bold">
                          NEW
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">{a.village_name}</td>
                    <td className="px-3 py-2">{a.biomass_type}</td>
                    <td className="px-3 py-2 text-right font-bold">{a.allocated_tonnes} t</td>
                    <td className="px-3 py-2 text-right">
                      {formatINR(a.price_per_tonne_inr + a.transport_cost_per_tonne_inr)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">{a.reliability_score}/100</td>
                    <td className="px-3 py-2">
                      <RiskBadge risk={a.risk_classification} />
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">{formatINR(a.total_cost_inr)}</td>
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

function roundVal(n: number): number {
  return Math.round(n * 10) / 10;
}
