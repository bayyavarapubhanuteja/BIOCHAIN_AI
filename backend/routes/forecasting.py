"""AI Biomass Forecasting & Crop Residue Prediction API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from ml.crop_residue_model import HARVEST_SEASON_FACTORS, crop_residue_engine
from models.entities import Village
from schemas.api_schemas import ForecastRequest

router = APIRouter(prefix="/api/forecasting", tags=["AI Biomass Forecasting"])


@router.get("/villages")
def get_village_defaults(db: Session = Depends(get_db)):
    villages = db.query(Village).order_by(Village.village_code).all()
    return {
        "harvest_periods": list(HARVEST_SEASON_FACTORS.keys()),
        "villages": [
            {
                "village_code": v.village_code,
                "name": v.name,
                "district": v.district,
                "primary_crop": v.primary_crop,
                "cultivated_area_ha": v.cultivated_area_ha,
                "expected_yield_t_per_ha": v.expected_yield_t_per_ha,
                "residue_to_product_ratio": v.residue_to_product_ratio,
                "recoverable_pct": round(v.recoverable_pct * 100.0, 1),
                "estimated_biomass_tonnes": v.estimated_biomass_tonnes,
                "distance_to_plant_km": v.distance_to_plant_km,
            }
            for v in villages
        ],
    }


@router.post("/predict")
def predict_crop_residue(payload: ForecastRequest, db: Session = Depends(get_db)):
    villages = db.query(Village).all()
    return crop_residue_engine.predict(
        village_name=payload.village_name,
        crop_type=payload.crop_type,
        cultivated_area=payload.cultivated_area,
        area_unit=payload.area_unit,
        expected_yield_t_per_ha=payload.expected_yield_t_per_ha,
        residue_to_product_ratio=payload.residue_to_product_ratio,
        recoverable_pct=payload.recoverable_pct,
        harvesting_period=payload.harvesting_period,
        villages=villages,
    )
