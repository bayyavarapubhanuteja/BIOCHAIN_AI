"""Smart Procurement Optimizer API routes."""

import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from ml.supplier_reliability_model import supplier_reliability_engine
from models.entities import PlantSettings, ProcurementRun, Supplier
from optimization.procurement_optimizer import run_procurement_optimization
from schemas.api_schemas import ProcurementRequest
from services.supply_chain_service import get_or_compute_active_procurement

router = APIRouter(prefix="/api/procurement", tags=["Smart Procurement"])


@router.get("/latest")
def get_latest_procurement(db: Session = Depends(get_db)):
    return get_or_compute_active_procurement(db)


@router.post("/optimize")
def optimize_procurement(payload: ProcurementRequest, db: Session = Depends(get_db)):
    settings = db.query(PlantSettings).first()
    suppliers = db.query(Supplier).all()
    evaluated = supplier_reliability_engine.evaluate_all(suppliers)

    result = run_procurement_optimization(
        evaluated_suppliers=evaluated,
        required_quantity_tonnes=payload.required_quantity_tonnes,
        max_budget_inr=payload.max_budget_inr,
        max_radius_km=payload.max_radius_km,
        preferred_crop=payload.preferred_crop,
        min_quality_score=payload.min_quality_score,
        min_reliability_score=payload.min_reliability_score,
        delivery_deadline_hrs=payload.delivery_deadline_hrs,
        transport_rate_per_km_inr=settings.default_transport_rate_inr_per_km if settings else 42.0,
        exclude_high_risk=payload.exclude_high_risk,
        reliability_engine=supplier_reliability_engine,
    )

    if payload.save_plan:
        opt = result["optimized_plan"]
        run_record = ProcurementRun(
            required_quantity_tonnes=payload.required_quantity_tonnes,
            max_budget_inr=payload.max_budget_inr,
            max_radius_km=payload.max_radius_km,
            preferred_crop=payload.preferred_crop,
            min_quality_score=payload.min_quality_score,
            min_reliability_score=payload.min_reliability_score,
            delivery_deadline_hrs=payload.delivery_deadline_hrs,
            total_allocated_tonnes=opt["total_allocated_tonnes"],
            unmet_demand_tonnes=opt["unmet_demand_tonnes"],
            procurement_cost_inr=opt["procurement_cost_inr"],
            transport_cost_inr=opt["transport_cost_inr"],
            total_cost_inr=opt["total_cost_inr"],
            baseline_total_cost_inr=result["cheapest_first_baseline"]["total_cost_inr"],
            allocations_json=json.dumps(opt["allocations"]),
        )
        db.add(run_record)
        db.commit()

    return result
