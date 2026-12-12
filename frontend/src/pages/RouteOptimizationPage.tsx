import React, { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from 'react-leaflet';
import { Download, RefreshCw, Route as RouteIcon, Truck } from 'lucide-react';
import { DemoBanner, KpiCard, LoadingPanel, PageHeader } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { exportToCsv, formatINR } from '../utils/formatters';

const ROUTE_COLORS = ['#113826', '#2563eb', '#7c3aed', '#d97706', '#0d9488', '#db2777', '#4b6b3c', '#0284c7'];

export function RouteOptimizationPage() {
  const [routeViaHub, setRouteViaHub] = useState(true);
  const [customDemand, setCustomDemand] = useState<string>('');
  const [data, setData] = useState<any>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const runRouting = async (viaHub = routeViaHub, demandStr = customDemand) => {
    setRunning(true);
    try {
      const demandNum = demandStr.trim() ? Number(demandStr) : undefined;
      const res = await api.optimizeRoutes({
        route_via_aggregation_centre: viaHub,
        use_latest_procurement: demandNum === undefined,
        custom_demand_tonnes: demandNum,
      });
      setData(res);
    } finally {
      setLoading(false);
      setRunning(false);
    }
  };

  useEffect(() => {
    runRouting();
  }, []);

  if (loading && !data) return <LoadingPanel label="Computing Capacitated Vehicle Routing (2-Opt CVRP)..." />;

  const visibleRoutes =
    selectedVehicle === 'ALL'
      ? data.routes
      : data.routes.filter((r: any) => r.vehicle_code === selectedVehicle);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Vehicle Route Optimization"
        badge="Capacitated Nearest-Neighbour + 2-Opt"
        description="Optimize pickup sequences across the 10-vehicle fleet from farms through aggregation centres to the CBG plant"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                exportToCsv(
                  'biochain_vehicle_routes.csv',
                  data.routes.map((r: any) => ({
                    vehicle_code: r.vehicle_code,
                    vehicle_type: r.vehicle_type,
                    load_tonnes: r.load_tonnes,
                    capacity_tonnes: r.capacity_tonnes,
                    utilization_pct: r.utilization_pct,
                    stops_count: r.stops_count,
                    total_distance_km: r.total_distance_km,
                    estimated_cost_inr: r.estimated_cost_inr,
                    sequence: r.pickup_sequence.map((s: any) => `${s.supplier_code}(${s.pickup_tonnes}t)`).join(' -> '),
                  }))
                )
              }
              className="px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Routes CSV
            </button>
            <button
              onClick={() => runRouting(routeViaHub, customDemand)}
              disabled={running}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#113826] text-white hover:bg-[#184b33] flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} /> Recalculate Routes
            </button>
          </div>
        }
      />

      <DemoBanner text={data.traffic_disclaimer} />

      {/* Controls & KPIs */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={routeViaHub}
              onChange={(e) => {
                setRouteViaHub(e.target.checked);
                runRouting(e.target.checked, customDemand);
              }}
              className="rounded accent-[#113826]"
            />
            Consolidate via Aggregation Centres before CBG Plant
          </label>
          <div className="flex items-center gap-2">
            <span className="text-slate-600 font-medium">Override Demand (t):</span>
            <input
              type="number"
              placeholder="Active plan"
              value={customDemand}
              onChange={(e) => setCustomDemand(e.target.value)}
              className="w-24 rounded-lg border border-[#dce1d6] px-2.5 py-1 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-600 font-medium">Highlight Vehicle:</span>
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="rounded-lg border border-[#dce1d6] px-2.5 py-1 text-xs bg-[#f9faf7]"
            >
              <option value="ALL">All Dispatched ({data.vehicles_dispatched})</option>
              {data.routes.map((r: any) => (
                <option key={r.vehicle_code} value={r.vehicle_code}>
                  {r.vehicle_code} ({r.load_tonnes}/{r.capacity_tonnes}t)
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="text-xs font-semibold text-[#113826]">
          Distance saved vs unoptimized direct trips: {data.distance_saved_km} km
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Vehicles Dispatched"
          value={`${data.vehicles_dispatched} / ${data.total_fleet_size}`}
          subtitle={`${data.total_pickup_tonnes} t scheduled for pickup`}
          icon={<Truck className="w-5 h-5" />}
        />
        <KpiCard
          title="Total Route Distance"
          value={`${data.total_route_distance_km} km`}
          subtitle={`Baseline direct: ${data.baseline_unoptimized_distance_km} km`}
          icon={<RouteIcon className="w-5 h-5" />}
          accent="olive"
        />
        <KpiCard
          title="Estimated Transport Cost"
          value={formatINR(data.estimated_transport_cost_inr)}
          subtitle={`Baseline direct: ${formatINR(data.baseline_unoptimized_cost_inr)}`}
          icon={<Truck className="w-5 h-5" />}
          accent="amber"
        />
        <KpiCard
          title="Avg Capacity Utilization"
          value={`${data.avg_vehicle_utilization_pct}%`}
          subtitle={
            data.unassigned_tonnes > 0
              ? `${data.unassigned_tonnes} t requires 2nd trip`
              : 'All stops fit single-pass fleet'
          }
          icon={<Truck className="w-5 h-5" />}
          accent="forest"
        />
      </div>

      {/* Route Map */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs">
        <div className="h-[420px] rounded-xl overflow-hidden border border-[#dce1d6]">
          <MapContainer center={[data.plant.lat, data.plant.lng]} zoom={10} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {visibleRoutes.map((route: any, idx: number) => {
              const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
              const positions = route.waypoints.map((w: any) => [w.lat, w.lng]);
              return (
                <React.Fragment key={route.vehicle_code}>
                  <Polyline positions={positions} pathOptions={{ color, weight: 3.5, opacity: 0.85 }} />
                  {route.pickup_sequence.map((stop: any) => (
                    <CircleMarker
                      key={`${route.vehicle_code}-${stop.sequence_order}-${stop.supplier_code}`}
                      center={[stop.lat, stop.lng]}
                      radius={6}
                      pathOptions={{ color: '#fff', fillColor: color, fillOpacity: 0.95, weight: 1.5 }}
                    >
                      <Popup>
                        <div className="text-xs space-y-0.5">
                          <div className="font-bold">
                            {route.vehicle_code} · Stop #{stop.sequence_order}
                          </div>
                          <div>{stop.supplier_name} ({stop.village_name})</div>
                          <div>Pickup: {stop.pickup_tonnes} t ({stop.biomass_type})</div>
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                </React.Fragment>
              );
            })}

            {data.centres.map((c: any) => (
              <CircleMarker
                key={c.centre_code}
                center={[c.lat, c.lng]}
                radius={9}
                pathOptions={{ color: '#fff', fillColor: '#2563eb', fillOpacity: 1, weight: 2 }}
              >
                <Popup>
                  <div className="text-xs font-bold text-blue-700">{c.name}</div>
                </Popup>
              </CircleMarker>
            ))}

            <CircleMarker
              center={[data.plant.lat, data.plant.lng]}
              radius={12}
              pathOptions={{ color: '#a3e635', fillColor: '#113826', fillOpacity: 1, weight: 3 }}
            >
              <Popup>
                <div className="text-xs font-bold text-[#113826]">{data.plant.name} (Destination)</div>
              </Popup>
            </CircleMarker>
          </MapContainer>
        </div>
      </div>

      {/* Vehicle Assignments Table */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#112419]">Vehicle Assignments & Pickup Sequences</h3>
        <div className="space-y-3">
          {data.routes.map((r: any, idx: number) => (
            <div key={r.vehicle_code} className="p-4 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full inline-block"
                    style={{ backgroundColor: ROUTE_COLORS[idx % ROUTE_COLORS.length] }}
                  />
                  <strong className="text-sm text-[#112419]">
                    {r.vehicle_code} · {r.vehicle_type}
                  </strong>
                  <span className="text-xs text-slate-500">({r.registration_no})</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span>
                    Load: <strong>{r.load_tonnes} / {r.capacity_tonnes} t ({r.utilization_pct}%)</strong>
                  </span>
                  <span>
                    Distance: <strong>{r.total_distance_km} km</strong>
                  </span>
                  <span>
                    Est Cost: <strong className="text-[#113826]">{formatINR(r.estimated_cost_inr)}</strong>
                  </span>
                </div>
              </div>
              <div className="text-xs text-slate-700 flex flex-wrap items-center gap-1.5 pt-1">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-medium">
                  {r.base_centre_code}
                </span>
                {r.pickup_sequence.map((stop: any) => (
                  <React.Fragment key={`${stop.sequence_order}-${stop.supplier_code}`}>
                    <span className="text-slate-400">→</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#dce1d6]">
                      #{stop.sequence_order} {stop.supplier_name} ({stop.pickup_tonnes}t)
                    </span>
                  </React.Fragment>
                ))}
                <span className="text-slate-400">→</span>
                <span className="px-2 py-0.5 rounded bg-[#113826] text-[#a3e635] font-semibold">
                  CBG Plant
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
