"""Dashboard and Biomass Availability Map API routes."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from ml.supplier_reliability_model import supplier_reliability_engine
from models.entities import AggregationCentre, CBGPlant, Supplier, Village
from services.supply_chain_service import build_dashboard_overview

router = APIRouter(prefix="/api", tags=["Dashboard & Map"])


@router.get("/dashboard/overview")
def get_dashboard_overview(db: Session = Depends(get_db)):
    return build_dashboard_overview(db)


@router.get("/map/network")
def get_biomass_map_network(
    crop_type: str = Query(default="All"),
    min_quantity: float = Query(default=0.0, ge=0.0),
    max_distance_km: float = Query(default=100.0, ge=1.0),
    availability: str = Query(default="all"),  # all | available | unavailable
    db: Session = Depends(get_db),
):
    plant = db.query(CBGPlant).first()
    villages = db.query(Village).all()
    centres = db.query(AggregationCentre).all()
    suppliers = db.query(Supplier).all()
    evaluated = supplier_reliability_engine.evaluate_all(suppliers)

    filtered_suppliers = []
    for s in evaluated:
        if crop_type != "All" and s["biomass_type"].lower() != crop_type.lower():
            continue
        if s["available_quantity_tonnes"] < min_quantity:
            continue
        if s["distance_to_plant_km"] > max_distance_km:
            continue
        if availability == "available" and not s["is_available"]:
            continue
        if availability == "unavailable" and s["is_available"]:
            continue
        filtered_suppliers.append(s)

    # Identify village shortage zones dynamically based on low available tonnage or high-risk concentration
    village_list = []
    for v in villages:
        v_sups = [s for s in evaluated if s["village_id"] == v.id]
        v_avail = round(sum(s["available_quantity_tonnes"] for s in v_sups if s["is_available"]), 1)
        high_risk_count = sum(1 for s in v_sups if s["risk_classification"] == "High Risk" or not s["is_available"])
        is_shortage_zone = v_avail < 40.0 or high_risk_count >= 2
        village_list.append({
            "id": v.id,
            "village_code": v.village_code,
            "name": v.name,
            "district": v.district,
            "lat": v.lat,
            "lng": v.lng,
            "primary_crop": v.primary_crop,
            "cultivated_area_ha": v.cultivated_area_ha,
            "estimated_biomass_tonnes": v.estimated_biomass_tonnes,
            "available_supplier_tonnes": v_avail,
            "distance_to_plant_km": v.distance_to_plant_km,
            "is_shortage_zone": is_shortage_zone,
        })

    return {
        "is_synthetic": True,
        "plant": {
            "plant_code": plant.plant_code,
            "name": plant.name,
            "region": plant.region,
            "lat": plant.lat,
            "lng": plant.lng,
            "daily_demand_tonnes": plant.daily_demand_tonnes,
            "current_inventory_tonnes": plant.current_inventory_tonnes,
            "storage_capacity_tonnes": plant.storage_capacity_tonnes,
        },
        "centres": [
            {
                "centre_code": c.centre_code,
                "name": c.name,
                "lat": c.lat,
                "lng": c.lng,
                "storage_capacity_tonnes": c.storage_capacity_tonnes,
                "current_stock_tonnes": c.current_stock_tonnes,
                "distance_to_plant_km": c.distance_to_plant_km,
            }
            for c in centres
        ],
        "villages": village_list,
        "suppliers": filtered_suppliers,
        "total_matching_suppliers": len(filtered_suppliers),
        "total_matching_tonnes": round(sum(s["available_quantity_tonnes"] for s in filtered_suppliers), 1),
    }
