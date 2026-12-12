"""FastAPI entry point for BioChain AI – Intelligent Biomass Supply Chain Platform."""

from contextlib import asynccontextmanager
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from data.seed_data import seed_database
from database import Base, SessionLocal, engine
from routes import (
    aggregation,
    analytics,
    dashboard,
    digital_twin,
    forecasting,
    inventory,
    procurement,
    routing,
    settings,
    shortages,
    suppliers,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="BioChain AI – Intelligent Biomass Supply Chain Platform",
    description="HP PowerLab 3.0 (HPRGE) Decision Support API for CBG Biomass Procurement & Logistics.",
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost:4173",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in cors_origins] + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "BioChain AI Backend",
        "version": "1.0.0",
    }


app.include_router(dashboard.router)
app.include_router(suppliers.router)
app.include_router(forecasting.router)
app.include_router(procurement.router)
app.include_router(aggregation.router)
app.include_router(routing.router)
app.include_router(digital_twin.router)
app.include_router(inventory.router)
app.include_router(shortages.router)
app.include_router(analytics.router)
app.include_router(settings.router)
