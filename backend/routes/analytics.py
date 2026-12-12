"""Performance Analytics API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from services.supply_chain_service import build_performance_analytics

router = APIRouter(prefix="/api/analytics", tags=["Performance Analytics"])


@router.get("/performance")
def get_performance_analytics(db: Session = Depends(get_db)):
    return build_performance_analytics(db)
