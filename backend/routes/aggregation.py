"""Aggregation Centre Recommendation API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models.entities import AggregationCentre, CBGPlant, PlantSettings, Supplier
from optimization.aggregation_optimizer import run_aggregation_analysis
from schemas.api_schemas import AggregationRequest

router = APIRouter(prefix="/api/aggregation", tags=["Aggregation Centres"])


@router.post("/recommend")
def recommend_aggregation_centres(payload: AggregationRequest, db: Session = Depends(get_db)):
    suppliers = db.query(Supplier).all()
    centres = db.query(AggregationCentre).all()
    plant = db.query(CBGPlant).first()
    settings = db.query(PlantSettings).first()
    rate = settings.default_transport_rate_inr_per_km if settings else 42.0
    return run_aggregation_analysis(
        suppliers=suppliers,
        centres=centres,
        plant=plant,
        num_centres=payload.num_centres,
        transport_rate_per_km=rate,
    )
