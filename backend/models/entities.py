"""SQLAlchemy ORM models for the BioChain AI demonstration dataset."""

from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from database import Base


class CBGPlant(Base):
    __tablename__ = "cbg_plants"

    id = Column(Integer, primary_key=True, index=True)
    plant_code = Column(String(32), unique=True, nullable=False)
    name = Column(String(128), nullable=False)
    region = Column(String(128), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    daily_demand_tonnes = Column(Float, nullable=False, default=100.0)
    storage_capacity_tonnes = Column(Float, nullable=False, default=1200.0)
    current_inventory_tonnes = Column(Float, nullable=False, default=420.0)
    target_gas_output_tpd = Column(Float, nullable=False, default=12.0)


class Village(Base):
    __tablename__ = "villages"

    id = Column(Integer, primary_key=True, index=True)
    village_code = Column(String(32), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    district = Column(String(100), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    cultivated_area_ha = Column(Float, nullable=False)
    primary_crop = Column(String(50), nullable=False)
    secondary_crop = Column(String(50), nullable=False)
    expected_yield_t_per_ha = Column(Float, nullable=False)
    residue_to_product_ratio = Column(Float, nullable=False)
    recoverable_pct = Column(Float, nullable=False)
    estimated_biomass_tonnes = Column(Float, nullable=False)
    historical_biomass_tonnes = Column(Float, nullable=False)
    distance_to_plant_km = Column(Float, nullable=False)

    suppliers = relationship("Supplier", back_populates="village")


class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    supplier_code = Column(String(32), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    village_id = Column(Integer, ForeignKey("villages.id"), nullable=False)
    village_name = Column(String(100), nullable=False)
    biomass_type = Column(String(50), nullable=False)  # Paddy Straw | Wheat Straw
    available_quantity_tonnes = Column(Float, nullable=False)
    verified_quantity_tonnes = Column(Float, nullable=False)
    price_per_tonne_inr = Column(Float, nullable=False)
    avg_moisture_pct = Column(Float, nullable=False)
    quality_score = Column(Float, nullable=False)  # 0-100
    historical_deliveries = Column(Integer, nullable=False)
    on_time_deliveries = Column(Integer, nullable=False)
    delayed_deliveries = Column(Integer, nullable=False)
    rejected_deliveries = Column(Integer, nullable=False)
    supply_consistency = Column(Float, nullable=False)  # 0-1
    avg_delivery_delay_hrs = Column(Float, nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    distance_to_plant_km = Column(Float, nullable=False)
    is_available = Column(Boolean, nullable=False, default=True)
    is_verified = Column(Boolean, nullable=False, default=True)

    village = relationship("Village", back_populates="suppliers")


class AggregationCentre(Base):
    __tablename__ = "aggregation_centres"

    id = Column(Integer, primary_key=True, index=True)
    centre_code = Column(String(32), unique=True, nullable=False)
    name = Column(String(120), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    storage_capacity_tonnes = Column(Float, nullable=False)
    current_stock_tonnes = Column(Float, nullable=False)
    operating_cost_per_tonne_inr = Column(Float, nullable=False)
    distance_to_plant_km = Column(Float, nullable=False)


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_code = Column(String(32), unique=True, nullable=False)
    vehicle_type = Column(String(80), nullable=False)
    registration_no = Column(String(32), nullable=False)
    capacity_tonnes = Column(Float, nullable=False)
    rate_per_km_inr = Column(Float, nullable=False)
    fixed_trip_cost_inr = Column(Float, nullable=False)
    base_centre_code = Column(String(32), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)


class InventoryBatch(Base):
    __tablename__ = "inventory_batches"

    id = Column(Integer, primary_key=True, index=True)
    batch_code = Column(String(40), unique=True, nullable=False, index=True)
    supplier_code = Column(String(32), nullable=False)
    supplier_name = Column(String(120), nullable=False)
    biomass_type = Column(String(50), nullable=False)
    quantity_tonnes = Column(Float, nullable=False)
    storage_zone = Column(String(64), nullable=False)
    moisture_pct = Column(Float, nullable=False)
    contamination_pct = Column(Float, nullable=False)
    quality_status = Column(String(32), nullable=False)  # Approved | Conditional | Rejected
    age_days = Column(Integer, nullable=False, default=1)
    received_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    notes = Column(Text, nullable=True)


class ProcurementRun(Base):
    __tablename__ = "procurement_runs"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    required_quantity_tonnes = Column(Float, nullable=False)
    max_budget_inr = Column(Float, nullable=False)
    max_radius_km = Column(Float, nullable=False)
    preferred_crop = Column(String(50), nullable=False)
    min_quality_score = Column(Float, nullable=False)
    min_reliability_score = Column(Float, nullable=False)
    delivery_deadline_hrs = Column(Float, nullable=False)
    total_allocated_tonnes = Column(Float, nullable=False)
    unmet_demand_tonnes = Column(Float, nullable=False)
    procurement_cost_inr = Column(Float, nullable=False)
    transport_cost_inr = Column(Float, nullable=False)
    total_cost_inr = Column(Float, nullable=False)
    baseline_total_cost_inr = Column(Float, nullable=False)
    allocations_json = Column(Text, nullable=False)


class PlantSettings(Base):
    __tablename__ = "plant_settings"

    id = Column(Integer, primary_key=True, index=True)
    daily_demand_tonnes = Column(Float, nullable=False, default=100.0)
    storage_capacity_tonnes = Column(Float, nullable=False, default=1200.0)
    default_transport_rate_inr_per_km = Column(Float, nullable=False, default=42.0)
    max_acceptable_moisture_pct = Column(Float, nullable=False, default=18.0)
    min_acceptable_quality_score = Column(Float, nullable=False, default=70.0)
    min_acceptable_reliability_score = Column(Float, nullable=False, default=65.0)
    max_procurement_radius_km = Column(Float, nullable=False, default=45.0)
    low_stock_threshold_tonnes = Column(Float, nullable=False, default=250.0)
