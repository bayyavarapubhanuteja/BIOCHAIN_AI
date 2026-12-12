"""Smart Vehicle Route Optimization API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from ml.supplier_reliability_model import supplier_reliability_engine
from models.entities import AggregationCentre, CBGPlant, PlantSettings, Supplier, Vehicle
from optimization.procurement_optimizer import run_procurement_optimization
from optimization.route_optimizer import optimize_collection_routes
from schemas.api_schemas import RouteRequest
from services.supply_chain_service import get_or_compute_active_procurement

router = APIRouter(prefix="/api/routes", tags=["Route Optimization"])


@router.post("/optimize")
def optimize_routes(payload: RouteRequest, db: Session = Depends(get_db)):
    plant = db.query(CBGPlant).first()
    settings = db.query(PlantSettings).first()
    centres = db.query(AggregationCentre).all()
    vehicles = db.query(Vehicle).all()

    if payload.custom_demand_tonnes is not None or not payload.use_latest_procurement:
        suppliers = db.query(Supplier).all()
        evaluated = supplier_reliability_engine.evaluate_all(suppliers)
        demand = payload.custom_demand_tonnes or plant.daily_demand_tonnes
        proc = run_procurement_optimization(
            evaluated_suppliers=evaluated,
            required_quantity_tonnes=demand,
            max_budget_inr=demand * 3600.0,
            max_radius_km=settings.max_procurement_radius_km if settings else 45.0,
            preferred_crop="All",
            min_quality_score=settings.min_acceptable_quality_score if settings else 70.0,
            min_reliability_score=settings.min_acceptable_reliability_score if settings else 65.0,
            delivery_deadline_hrs=24.0,
            transport_rate_per_km_inr=settings.default_transport_rate_inr_per_km if settings else 42.0,
            exclude_high_risk=True,
        )
        allocations = proc["optimized_plan"]["allocations"]
    else:
        active = get_or_compute_active_procurement(db)
        allocations = active["allocations"]

    route_res = optimize_collection_routes(
        allocations=allocations,
        vehicles=vehicles,
        centres=centres,
        plant=plant,
        route_via_aggregation_centre=payload.route_via_aggregation_centre,
    )

    return {
        **route_res,
        "plant": {
            "name": plant.name,
            "lat": plant.lat,
            "lng": plant.lng,
        },
        "centres": [
            {
                "centre_code": c.centre_code,
                "name": c.name,
                "lat": c.lat,
                "lng": c.lng,
            }
            for c in centres
        ],
    }
