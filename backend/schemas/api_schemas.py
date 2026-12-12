"""Pydantic request and response schemas for BioChain AI APIs."""

from typing import Optional
from pydantic import BaseModel, Field


class ForecastRequest(BaseModel):
    village_name: str = Field(default="Gharaunda")
    crop_type: str = Field(default="Paddy Straw")
    cultivated_area: float = Field(default=860.0, gt=0, le=50000)
    area_unit: str = Field(default="hectares")  # hectares | acres
    expected_yield_t_per_ha: float = Field(default=6.2, gt=0, le=30)
    residue_to_product_ratio: float = Field(default=1.5, gt=0, le=5)
    recoverable_pct: float = Field(default=72.0, gt=0, le=100)
    harvesting_period: str = Field(default="Kharif Peak (Oct-Nov)")


class ProcurementRequest(BaseModel):
    required_quantity_tonnes: float = Field(default=100.0, gt=0, le=5000)
    max_budget_inr: float = Field(default=340000.0, gt=0)
    max_radius_km: float = Field(default=45.0, gt=1, le=200)
    preferred_crop: str = Field(default="All")  # All | Paddy Straw | Wheat Straw
    min_quality_score: float = Field(default=70.0, ge=0, le=100)
    min_reliability_score: float = Field(default=65.0, ge=0, le=100)
    delivery_deadline_hrs: float = Field(default=24.0, gt=1, le=168)
    exclude_high_risk: bool = Field(default=True)
    save_plan: bool = Field(default=True)


class AggregationRequest(BaseModel):
    num_centres: int = Field(default=3, ge=2, le=6)


class RouteRequest(BaseModel):
    route_via_aggregation_centre: bool = Field(default=True)
    use_latest_procurement: bool = Field(default=True)
    custom_demand_tonnes: Optional[float] = Field(default=None, gt=0, le=2000)


class DigitalTwinRequest(BaseModel):
    scenario_id: str = Field(default="baseline")
    target_supplier_code: Optional[str] = Field(default=None)
    custom_demand_tonnes: Optional[float] = Field(default=None, gt=0, le=2000)


class InventoryCreateRequest(BaseModel):
    supplier_code: str
    biomass_type: str
    quantity_tonnes: float = Field(..., gt=0, le=500)
    storage_zone: str = Field(default="Yard A – Covered Shed")
    moisture_pct: float = Field(..., ge=5, le=45)
    contamination_pct: float = Field(default=1.8, ge=0, le=30)
    notes: Optional[str] = None


class InventoryUpdateRequest(BaseModel):
    quantity_delta_tonnes: Optional[float] = None  # positive for incoming, negative for outgoing
    new_quantity_tonnes: Optional[float] = Field(default=None, ge=0)
    moisture_pct: Optional[float] = Field(default=None, ge=5, le=45)
    contamination_pct: Optional[float] = Field(default=None, ge=0, le=30)
    quality_status: Optional[str] = None  # Approved | Conditional | Rejected
    notes: Optional[str] = None


class ShortageAnalysisRequest(BaseModel):
    daily_demand_tonnes: float = Field(default=100.0, gt=0, le=2000)
    expected_supply_pct: float = Field(default=100.0, ge=10, le=150)
    horizon_days: int = Field(default=7, ge=1, le=30)


class SupplierToggleRequest(BaseModel):
    is_available: bool


class SettingsUpdateRequest(BaseModel):
    daily_demand_tonnes: Optional[float] = Field(default=None, gt=0, le=2000)
    storage_capacity_tonnes: Optional[float] = Field(default=None, gt=100, le=20000)
    default_transport_rate_inr_per_km: Optional[float] = Field(default=None, gt=10, le=200)
    max_acceptable_moisture_pct: Optional[float] = Field(default=None, ge=8, le=35)
    min_acceptable_quality_score: Optional[float] = Field(default=None, ge=0, le=100)
    min_acceptable_reliability_score: Optional[float] = Field(default=None, ge=0, le=100)
    max_procurement_radius_km: Optional[float] = Field(default=None, gt=5, le=200)
    low_stock_threshold_tonnes: Optional[float] = Field(default=None, ge=10, le=2000)
