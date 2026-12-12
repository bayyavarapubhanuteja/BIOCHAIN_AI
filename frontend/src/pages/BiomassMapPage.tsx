import React, { useEffect, useState } from 'react';
import { Circle, CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import { Filter, MapPin, RefreshCw } from 'lucide-react';
import { DemoBanner, LoadingPanel, PageHeader, RiskBadge } from '../components/ui/SharedUI';
import { api } from '../services/api';
import { formatINR } from '../utils/formatters';

export function BiomassMapPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [cropType, setCropType] = useState('All');
  const [minQuantity, setMinQuantity] = useState(0);
  const [maxDistance, setMaxDistance] = useState(60);
  const [availability, setAvailability] = useState('all');

  const fetchMap = async () => {
    setLoading(true);
    try {
      const res = await api.getMapNetwork({
        crop_type: cropType,
        min_quantity: minQuantity,
        max_distance_km: maxDistance,
        availability,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMap();
  }, [cropType, minQuantity, maxDistance, availability]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Biomass Availability Map"
        badge="OpenStreetMap + Leaflet"
        description="Interactive geospatial view of 50 suppliers, 20 villages, 3 aggregation centres, 1 CBG plant, and shortage zones"
        actions={
          <button
            onClick={fetchMap}
            className="px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#e3e7de] hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reload Map
          </button>
        }
      />

      <DemoBanner text="Synthetic geographical coordinates in the Karnal–Panipat agricultural belt (Haryana, India) for demonstration purposes." />

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Biomass Crop Type
          </label>
          <select
            value={cropType}
            onChange={(e) => setCropType(e.target.value)}
            className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
          >
            <option value="All">All Crops (Paddy & Wheat)</option>
            <option value="Paddy Straw">Paddy Straw</option>
            <option value="Wheat Straw">Wheat Straw</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Min Quantity: <span className="text-[#113826] font-bold">{minQuantity} t</span>
          </label>
          <input
            type="range"
            min={0}
            max={45}
            step={5}
            value={minQuantity}
            onChange={(e) => setMinQuantity(Number(e.target.value))}
            className="w-full accent-[#113826]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Max Distance: <span className="text-[#113826] font-bold">{maxDistance} km</span>
          </label>
          <input
            type="range"
            min={10}
            max={65}
            step={5}
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="w-full accent-[#113826]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Supplier Availability
          </label>
          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="w-full rounded-lg border border-[#dce1d6] px-3 py-2 text-xs bg-[#f9faf7]"
          >
            <option value="all">All Suppliers</option>
            <option value="available">Available Only</option>
            <option value="unavailable">Unavailable Only</option>
          </select>
        </div>

        <div className="p-2.5 rounded-lg bg-[#edf2e7] text-xs text-[#113826]">
          <div className="font-semibold">
            {data ? `${data.total_matching_suppliers} Suppliers Shown` : 'Loading...'}
          </div>
          <div className="text-[11px] text-[#4b6b3c]">
            {data ? `${data.total_matching_tonnes} tonnes matching filters` : ''}
          </div>
        </div>
      </div>

      {/* Map + Legend */}
      {loading && !data ? (
        <LoadingPanel label="Loading geospatial catchment..." />
      ) : (
        <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 pb-2 border-b border-[#ecefe8]">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#113826] inline-block" /> CBG Plant (1)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-blue-600 inline-block" /> Aggregation Centre (3)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Reliable Supplier
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Moderate Risk Supplier
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" /> High Risk / Unavailable
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-rose-500/25 border border-rose-500 inline-block" /> Supply Shortage Zone
            </span>
          </div>

          <div className="h-[520px] rounded-xl overflow-hidden border border-[#dce1d6]">
            <MapContainer
              center={[data.plant.lat, data.plant.lng]}
              zoom={10}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Radius ring */}
              <Circle
                center={[data.plant.lat, data.plant.lng]}
                radius={maxDistance * 1000}
                pathOptions={{ color: '#4b6b3c', fillOpacity: 0.03, dashArray: '6 6', weight: 1.5 }}
              />

              {/* Shortage Zones & Village Markers */}
              {data.villages.map((v: any) =>
                v.is_shortage_zone ? (
                  <Circle
                    key={`zone-${v.village_code}`}
                    center={[v.lat, v.lng]}
                    radius={2200}
                    pathOptions={{ color: '#e11d48', fillColor: '#e11d48', fillOpacity: 0.14, weight: 1 }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <div className="font-bold text-rose-700">Supply Shortage Zone: {v.name}</div>
                        <div>Available supplier stock: {v.available_supplier_tonnes} t</div>
                        <div>Primary crop: {v.primary_crop}</div>
                      </div>
                    </Popup>
                  </Circle>
                ) : null
              )}

              {/* CBG Plant */}
              <CircleMarker
                center={[data.plant.lat, data.plant.lng]}
                radius={13}
                pathOptions={{ color: '#a3e635', fillColor: '#113826', fillOpacity: 1, weight: 3 }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-[#113826] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {data.plant.name}
                    </div>
                    <div>Daily Demand: {data.plant.daily_demand_tonnes} t/day</div>
                    <div>Current Inventory: {data.plant.current_inventory_tonnes} t</div>
                  </div>
                </Popup>
              </CircleMarker>

              {/* Aggregation Centres */}
              {data.centres.map((c: any) => (
                <CircleMarker
                  key={c.centre_code}
                  center={[c.lat, c.lng]}
                  radius={10}
                  pathOptions={{ color: '#ffffff', fillColor: '#2563eb', fillOpacity: 0.95, weight: 2 }}
                >
                  <Popup>
                    <div className="text-xs space-y-1">
                      <div className="font-bold text-blue-700">{c.name} ({c.centre_code})</div>
                      <div>Storage Capacity: {c.storage_capacity_tonnes} t</div>
                      <div>Current Stock: {c.current_stock_tonnes} t</div>
                      <div>Distance to Plant: {c.distance_to_plant_km} km</div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

              {/* Suppliers */}
              {data.suppliers.map((s: any) => {
                const color = !s.is_available || s.risk_classification === 'High Risk'
                  ? '#e11d48'
                  : s.risk_classification === 'Moderately Reliable'
                  ? '#d97706'
                  : '#10b981';
                return (
                  <CircleMarker
                    key={s.supplier_code}
                    center={[s.lat, s.lng]}
                    radius={6 + Math.min(5, s.available_quantity_tonnes / 10)}
                    pathOptions={{ color: '#ffffff', fillColor: color, fillOpacity: 0.9, weight: 1.5 }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1 min-w-[200px]">
                        <div className="font-bold text-[#112419]">{s.name}</div>
                        <div className="text-slate-500">
                          {s.supplier_code} · Village: <strong>{s.village_name}</strong>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pt-1 border-t border-slate-100">
                          <span>Biomass:</span>
                          <strong>{s.biomass_type}</strong>
                          <span>Available:</span>
                          <strong>{s.available_quantity_tonnes} t</strong>
                          <span>Price:</span>
                          <strong>{formatINR(s.price_per_tonne_inr)}/t</strong>
                          <span>Quality:</span>
                          <strong>{s.quality_score}/100</strong>
                          <span>Reliability:</span>
                          <strong>{s.reliability_score}/100</strong>
                          <span>Distance:</span>
                          <strong>{s.distance_to_plant_km} km</strong>
                        </div>
                        <div className="pt-1">
                          <RiskBadge risk={s.risk_classification} />
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>
        </div>
      )}
    </div>
  );
}
