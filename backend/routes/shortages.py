"""Supply Shortage Alerts & Gap Mitigation API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from schemas.api_schemas import ShortageAnalysisRequest
from services.supply_chain_service import build_shortage_analysis

router = APIRouter(prefix="/api/shortages", tags=["Supply Shortage Alerts"])


@router.post("/analyze")
def analyze_shortages(payload: ShortageAnalysisRequest, db: Session = Depends(get_db)):
    return build_shortage_analysis(
        db=db,
        daily_demand_tonnes=payload.daily_demand_tonnes,
        expected_supply_pct=payload.expected_supply_pct,
        horizon_days=payload.horizon_days,
    )
