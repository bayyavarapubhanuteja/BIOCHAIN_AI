"""Settings & Demonstration Dataset Reset API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from data.seed_data import SEED_METADATA, reset_database
from database import get_db
from models.entities import CBGPlant, PlantSettings
from schemas.api_schemas import SettingsUpdateRequest

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("")
def get_settings(db: Session = Depends(get_db)):
    plant = db.query(CBGPlant).first()
    settings = db.query(PlantSettings).first()
    return {
        "metadata": SEED_METADATA,
        "plant": {
            "plant_code": plant.plant_code,
            "name": plant.name,
            "region": plant.region,
            "lat": plant.lat,
            "lng": plant.lng,
            "daily_demand_tonnes": plant.daily_demand_tonnes,
            "storage_capacity_tonnes": plant.storage_capacity_tonnes,
            "current_inventory_tonnes": plant.current_inventory_tonnes,
        },
        "settings": {
            "daily_demand_tonnes": settings.daily_demand_tonnes,
            "storage_capacity_tonnes": settings.storage_capacity_tonnes,
            "default_transport_rate_inr_per_km": settings.default_transport_rate_inr_per_km,
            "max_acceptable_moisture_pct": settings.max_acceptable_moisture_pct,
            "min_acceptable_quality_score": settings.min_acceptable_quality_score,
            "min_acceptable_reliability_score": settings.min_acceptable_reliability_score,
            "max_procurement_radius_km": settings.max_procurement_radius_km,
            "low_stock_threshold_tonnes": settings.low_stock_threshold_tonnes,
        },
    }


@router.put("")
def update_settings(payload: SettingsUpdateRequest, db: Session = Depends(get_db)):
    plant = db.query(CBGPlant).first()
    settings = db.query(PlantSettings).first()

    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(settings, field, value)
        if field == "daily_demand_tonnes" and plant:
            plant.daily_demand_tonnes = value
        if field == "storage_capacity_tonnes" and plant:
            plant.storage_capacity_tonnes = value

    db.commit()
    return get_settings(db)


@router.post("/reset-demo")
def reset_demo_dataset(db: Session = Depends(get_db)):
    reset_database(db)
    return {"reset": True, "message": "Demonstration dataset restored to initial baseline."}
