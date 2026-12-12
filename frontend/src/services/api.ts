const API_BASE = import.meta.env.VITE_API_URL || '';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let msg = `API error ${res.status}`;
    try {
      const body = await res.json();
      msg = body.detail || msg;
    } catch {
      // ignore json parse failure
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  getDashboardOverview: () => request<any>('/api/dashboard/overview'),

  getMapNetwork: (params: {
    crop_type: string;
    min_quantity: number;
    max_distance_km: number;
    availability: string;
  }) => {
    const qs = new URLSearchParams({
      crop_type: params.crop_type,
      min_quantity: String(params.min_quantity),
      max_distance_km: String(params.max_distance_km),
      availability: params.availability,
    });
    return request<any>(`/api/map/network?${qs.toString()}`);
  },

  getForecastingVillages: () => request<any>('/api/forecasting/villages'),
  predictBiomass: (payload: {
    village_name: string;
    crop_type: string;
    cultivated_area: number;
    area_unit: string;
    expected_yield_t_per_ha: number;
    residue_to_product_ratio: number;
    recoverable_pct: number;
    harvesting_period: string;
  }) => request<any>('/api/forecasting/predict', { method: 'POST', body: JSON.stringify(payload) }),

  getSuppliers: (riskClass = 'All', cropType = 'All') =>
    request<any>(
      `/api/suppliers?risk_class=${encodeURIComponent(riskClass)}&crop_type=${encodeURIComponent(cropType)}`
    ),
  toggleSupplierAvailability: (supplierCode: string, isAvailable: boolean) =>
    request<any>(`/api/suppliers/${supplierCode}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ is_available: isAvailable }),
    }),

  optimizeProcurement: (payload: any) =>
    request<any>('/api/procurement/optimize', { method: 'POST', body: JSON.stringify(payload) }),
  getLatestProcurement: () => request<any>('/api/procurement/latest'),

  recommendAggregation: (numCentres: number) =>
    request<any>('/api/aggregation/recommend', {
      method: 'POST',
      body: JSON.stringify({ num_centres: numCentres }),
    }),

  optimizeRoutes: (payload: {
    route_via_aggregation_centre: boolean;
    use_latest_procurement: boolean;
    custom_demand_tonnes?: number;
  }) => request<any>('/api/routes/optimize', { method: 'POST', body: JSON.stringify(payload) }),

  simulateDigitalTwin: (payload: {
    scenario_id: string;
    target_supplier_code?: string;
    custom_demand_tonnes?: number;
  }) => request<any>('/api/digital-twin/simulate', { method: 'POST', body: JSON.stringify(payload) }),

  getInventory: () => request<any>('/api/inventory'),
  createInventoryBatch: (payload: any) =>
    request<any>('/api/inventory', { method: 'POST', body: JSON.stringify(payload) }),
  updateInventoryBatch: (batchCode: string, payload: any) =>
    request<any>(`/api/inventory/${batchCode}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getBatchQr: (batchCode: string) => request<any>(`/api/inventory/${batchCode}/qr`),

  analyzeShortages: (payload: {
    daily_demand_tonnes: number;
    expected_supply_pct: number;
    horizon_days: number;
  }) => request<any>('/api/shortages/analyze', { method: 'POST', body: JSON.stringify(payload) }),

  getPerformanceAnalytics: () => request<any>('/api/analytics/performance'),

  getSettings: () => request<any>('/api/settings'),
  updateSettings: (payload: any) =>
    request<any>('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  resetDemo: () => request<any>('/api/settings/reset-demo', { method: 'POST' }),
};
