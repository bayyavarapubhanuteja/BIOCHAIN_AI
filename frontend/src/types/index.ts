export type PageKey =
  | 'landing'
  | 'dashboard'
  | 'map'
  | 'forecasting'
  | 'procurement'
  | 'suppliers'
  | 'aggregation'
  | 'routes'
  | 'digital-twin'
  | 'inventory'
  | 'shortages'
  | 'analytics'
  | 'settings';

export type UserRole = 'CBG Plant Manager' | 'Biomass Aggregator' | 'Logistics Coordinator';

export interface SupplierRecord {
  id: number;
  supplier_code: string;
  name: string;
  village_id: number;
  village_name: string;
  biomass_type: string;
  available_quantity_tonnes: number;
  verified_quantity_tonnes: number;
  price_per_tonne_inr: number;
  avg_moisture_pct: number;
  quality_score: number;
  historical_deliveries: number;
  on_time_deliveries: number;
  delayed_deliveries: number;
  rejected_deliveries: number;
  supply_consistency: number;
  avg_delivery_delay_hrs: number;
  lat: number;
  lng: number;
  distance_to_plant_km: number;
  is_available: boolean;
  is_verified: boolean;
  reliability_score: number;
  risk_classification: 'Highly Reliable' | 'Moderately Reliable' | 'High Risk';
  features: {
    on_time_ratio: number;
    quality_consistency: number;
    delay_frequency: number;
    rejected_pct: number;
    fulfilment_ratio: number;
    avg_delay_hrs: number;
    moisture_pct: number;
  };
  risk_reasons: string[];
}

export interface InventoryBatch {
  id: number;
  batch_code: string;
  supplier_code: string;
  supplier_name: string;
  biomass_type: string;
  quantity_tonnes: number;
  storage_zone: string;
  moisture_pct: number;
  contamination_pct: number;
  quality_status: 'Approved' | 'Conditional' | 'Rejected';
  age_days: number;
  received_at: string | null;
  notes: string | null;
}

export interface ProcurementAllocation {
  supplier_code: string;
  name: string;
  village_name: string;
  biomass_type: string;
  allocated_tonnes: number;
  available_tonnes: number;
  price_per_tonne_inr: number;
  transport_cost_per_tonne_inr: number;
  distance_km: number;
  quality_score: number;
  reliability_score: number;
  risk_classification: string;
  avg_moisture_pct: number;
  est_delivery_hrs: number;
  procurement_cost_inr: number;
  transport_cost_inr: number;
  total_cost_inr: number;
  lat: number;
  lng: number;
  selection_reason: string;
}
