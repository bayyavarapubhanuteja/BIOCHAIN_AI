"""Supplier Intelligence & Reliability API routes."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
from ml.supplier_reliability_model import supplier_reliability_engine
from models.entities import Supplier
from schemas.api_schemas import SupplierToggleRequest

router = APIRouter(prefix="/api/suppliers", tags=["Supplier Intelligence"])


@router.get("")
def list_suppliers_with_reliability(
    risk_class: str = Query(default="All"),
    crop_type: str = Query(default="All"),
    db: Session = Depends(get_db),
):
    suppliers = db.query(Supplier).all()
    evaluated = supplier_reliability_engine.evaluate_all(suppliers)

    filtered = evaluated
    if risk_class != "All":
        filtered = [s for s in filtered if s["risk_classification"] == risk_class]
    if crop_type != "All":
        filtered = [s for s in filtered if s["biomass_type"].lower() == crop_type.lower()]

    risk_counts = {
        "Highly Reliable": sum(1 for s in evaluated if s["risk_classification"] == "Highly Reliable"),
        "Moderately Reliable": sum(1 for s in evaluated if s["risk_classification"] == "Moderately Reliable"),
        "High Risk": sum(1 for s in evaluated if s["risk_classification"] == "High Risk"),
    }

    # Build alternative recommendations for every High Risk or unavailable supplier
    high_risk_alerts = []
    for s in evaluated:
        if s["risk_classification"] == "High Risk" or not s["is_available"]:
            alts = supplier_reliability_engine.recommend_alternatives(s, evaluated, top_n=2)
            high_risk_alerts.append({
                "supplier": s,
                "alternatives": alts,
            })

    return {
        "is_simulated": True,
        "model_info": {
            "algorithm": "RandomForestClassifier (Scikit-learn)",
            "synthetic_test_accuracy": supplier_reliability_engine.accuracy,
            "training_samples": supplier_reliability_engine.training_samples,
            "disclaimer": (
                "Reliability scores and risk classifications are demonstration indicators derived from "
                "synthetic supplier histories, not verified real-world probabilities."
            ),
        },
        "risk_distribution": [
            {"category": k, "count": v} for k, v in risk_counts.items()
        ],
        "suppliers": filtered,
        "high_risk_alerts": high_risk_alerts,
    }


@router.patch("/{supplier_code}/availability")
def toggle_supplier_availability(
    supplier_code: str,
    payload: SupplierToggleRequest,
    db: Session = Depends(get_db),
):
    sup = db.query(Supplier).filter(Supplier.supplier_code == supplier_code).first()
    if not sup:
        raise HTTPException(status_code=404, detail=f"Supplier {supplier_code} not found")
    sup.is_available = payload.is_available
    db.commit()
    db.refresh(sup)
    evaluated = supplier_reliability_engine.evaluate_supplier(sup)
    return {"updated": True, "supplier": evaluated}


@router.get("/{supplier_code}/alternatives")
def get_supplier_alternatives(supplier_code: str, db: Session = Depends(get_db)):
    suppliers = db.query(Supplier).all()
    evaluated = supplier_reliability_engine.evaluate_all(suppliers)
    target = next((s for s in evaluated if s["supplier_code"] == supplier_code), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Supplier {supplier_code} not found")
    alts = supplier_reliability_engine.recommend_alternatives(target, evaluated, top_n=3)
    return {"target": target, "alternatives": alts}
