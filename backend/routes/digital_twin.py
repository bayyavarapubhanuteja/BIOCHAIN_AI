"""Biomass Digital Twin What-If Simulation API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from ml.supplier_reliability_model import supplier_reliability_engine
from models.entities import AggregationCentre, CBGPlant, PlantSettings, Supplier, Vehicle, Village
from schemas.api_schemas import DigitalTwinRequest
from simulation.digital_twin import run_digital_twin_simulation

router = APIRouter(prefix="/api/digital-twin", tags=["Digital Twin Simulator"])


@router.post("/simulate")
def simulate_digital_twin(payload: DigitalTwinRequest, db: Session = Depends(get_db)):
    plant = db.query(CBGPlant).first()
    settings = db.query(PlantSettings).first()
    villages = db.query(Village).all()
    centres = db.query(AggregationCentre).all()
    vehicles = db.query(Vehicle).all()
    suppliers = db.query(Supplier).all()

    evaluated = supplier_reliability_engine.evaluate_all(suppliers)

    return run_digital_twin_simulation(
        scenario_id=payload.scenario_id,
        evaluated_suppliers=evaluated,
        villages=villages,
        centres=centres,
        vehicles=vehicles,
        plant=plant,
        settings=settings,
        target_supplier_code=payload.target_supplier_code,
        custom_demand_tonnes=payload.custom_demand_tonnes,
    )
