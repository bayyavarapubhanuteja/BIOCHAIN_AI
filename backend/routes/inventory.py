"""Quality & Inventory Management API routes with persistent DB updates and QR traceability."""

import base64
from datetime import datetime
from io import BytesIO
import json
import qrcode
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.entities import CBGPlant, InventoryBatch, PlantSettings, Supplier
from schemas.api_schemas import InventoryCreateRequest, InventoryUpdateRequest

router = APIRouter(prefix="/api/inventory", tags=["Quality & Inventory"])


def _determine_quality_status(moisture_pct: float, contamination_pct: float, max_moisture: float) -> str:
    if moisture_pct > max_moisture + 3.5 or contamination_pct > 5.0:
        return "Rejected"
    if moisture_pct > max_moisture or contamination_pct > 2.5:
        return "Conditional"
    return "Approved"


def _sync_plant_inventory(db: Session) -> float:
    total = round(sum(b.quantity_tonnes for b in db.query(InventoryBatch).all()), 1)
    plant = db.query(CBGPlant).first()
    if plant:
        plant.current_inventory_tonnes = total
    db.commit()
    return total


def _serialize_batch(b: InventoryBatch) -> dict:
    return {
        "id": b.id,
        "batch_code": b.batch_code,
        "supplier_code": b.supplier_code,
        "supplier_name": b.supplier_name,
        "biomass_type": b.biomass_type,
        "quantity_tonnes": b.quantity_tonnes,
        "storage_zone": b.storage_zone,
        "moisture_pct": b.moisture_pct,
        "contamination_pct": b.contamination_pct,
        "quality_status": b.quality_status,
        "age_days": b.age_days,
        "received_at": b.received_at.isoformat() if b.received_at else None,
        "notes": b.notes,
    }


@router.get("")
def list_inventory(db: Session = Depends(get_db)):
    plant = db.query(CBGPlant).first()
    settings = db.query(PlantSettings).first()
    batches = db.query(InventoryBatch).order_by(InventoryBatch.age_days.desc()).all()

    total_qty = round(sum(b.quantity_tonnes for b in batches), 1)
    usable_qty = round(sum(b.quantity_tonnes for b in batches if b.quality_status != "Rejected"), 1)
    rejected_qty = round(sum(b.quantity_tonnes for b in batches if b.quality_status == "Rejected"), 1)
    low_stock_thresh = settings.low_stock_threshold_tonnes if settings else 250.0
    storage_cap = plant.storage_capacity_tonnes if plant else 1200.0

    ageing_alerts = [
        {
            "batch_code": b.batch_code,
            "supplier_name": b.supplier_name,
            "age_days": b.age_days,
            "quantity_tonnes": b.quantity_tonnes,
            "quality_status": b.quality_status,
        }
        for b in batches
        if b.age_days >= 14 or b.quality_status != "Approved"
    ]

    return {
        "summary": {
            "total_inventory_tonnes": total_qty,
            "usable_inventory_tonnes": usable_qty,
            "rejected_inventory_tonnes": rejected_qty,
            "storage_capacity_tonnes": storage_cap,
            "utilization_pct": round((total_qty / storage_cap) * 100.0, 1) if storage_cap > 0 else 0.0,
            "low_stock_threshold_tonnes": low_stock_thresh,
            "is_low_stock": usable_qty < low_stock_thresh,
            "avg_moisture_pct": round(
                sum(b.moisture_pct * b.quantity_tonnes for b in batches) / max(1.0, total_qty), 1
            ),
        },
        "ageing_alerts": ageing_alerts,
        "batches": [_serialize_batch(b) for b in batches],
    }


@router.post("")
def record_incoming_batch(payload: InventoryCreateRequest, db: Session = Depends(get_db)):
    supplier = db.query(Supplier).filter(Supplier.supplier_code == payload.supplier_code).first()
    if not supplier:
        raise HTTPException(status_code=404, detail=f"Supplier {payload.supplier_code} not found")

    settings = db.query(PlantSettings).first()
    max_moist = settings.max_acceptable_moisture_pct if settings else 18.0
    status = _determine_quality_status(payload.moisture_pct, payload.contamination_pct, max_moist)

    count = db.query(InventoryBatch).count() + 1
    batch_code = f"BCH-2026-{count:03d}"
    while db.query(InventoryBatch).filter(InventoryBatch.batch_code == batch_code).first():
        count += 1
        batch_code = f"BCH-2026-{count:03d}"

    batch = InventoryBatch(
        batch_code=batch_code,
        supplier_code=supplier.supplier_code,
        supplier_name=supplier.name,
        biomass_type=payload.biomass_type,
        quantity_tonnes=round(payload.quantity_tonnes, 1),
        storage_zone=payload.storage_zone,
        moisture_pct=round(payload.moisture_pct, 1),
        contamination_pct=round(payload.contamination_pct, 1),
        quality_status=status,
        age_days=0,
        received_at=datetime.utcnow(),
        notes=payload.notes or f"Incoming delivery from {supplier.village_name}",
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)
    _sync_plant_inventory(db)
    return {"created": True, "batch": _serialize_batch(batch)}


@router.patch("/{batch_code}")
def update_inventory_batch(
    batch_code: str,
    payload: InventoryUpdateRequest,
    db: Session = Depends(get_db),
):
    batch = db.query(InventoryBatch).filter(InventoryBatch.batch_code == batch_code).first()
    if not batch:
        raise HTTPException(status_code=404, detail=f"Batch {batch_code} not found")

    if payload.quantity_delta_tonnes is not None:
        new_qty = round(batch.quantity_tonnes + payload.quantity_delta_tonnes, 1)
        if new_qty < 0:
            raise HTTPException(status_code=400, detail="Outgoing quantity exceeds available batch stock")
        batch.quantity_tonnes = new_qty
    elif payload.new_quantity_tonnes is not None:
        batch.quantity_tonnes = round(payload.new_quantity_tonnes, 1)

    if payload.moisture_pct is not None:
        batch.moisture_pct = round(payload.moisture_pct, 1)
    if payload.contamination_pct is not None:
        batch.contamination_pct = round(payload.contamination_pct, 1)
    if payload.notes is not None:
        batch.notes = payload.notes

    if payload.quality_status is not None:
        batch.quality_status = payload.quality_status
    elif payload.moisture_pct is not None or payload.contamination_pct is not None:
        settings = db.query(PlantSettings).first()
        max_moist = settings.max_acceptable_moisture_pct if settings else 18.0
        batch.quality_status = _determine_quality_status(batch.moisture_pct, batch.contamination_pct, max_moist)

    db.commit()
    db.refresh(batch)
    _sync_plant_inventory(db)
    return {"updated": True, "batch": _serialize_batch(batch)}


@router.get("/{batch_code}/qr")
def generate_batch_qr(batch_code: str, db: Session = Depends(get_db)):
    batch = db.query(InventoryBatch).filter(InventoryBatch.batch_code == batch_code).first()
    if not batch:
        raise HTTPException(status_code=404, detail=f"Batch {batch_code} not found")

    trace_payload = {
        "platform": "BioChain AI – HPRGE",
        "batch_code": batch.batch_code,
        "supplier_code": batch.supplier_code,
        "supplier_name": batch.supplier_name,
        "biomass_type": batch.biomass_type,
        "quantity_tonnes": batch.quantity_tonnes,
        "moisture_pct": batch.moisture_pct,
        "quality_status": batch.quality_status,
        "storage_zone": batch.storage_zone,
    }
    qr = qrcode.QRCode(version=1, box_size=6, border=2)
    qr.add_data(json.dumps(trace_payload))
    qr.make(fit=True)
    img = qr.make_image(fill_color="#113826", back_color="white")
    buf = BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("utf-8")

    return {
        "batch_code": batch.batch_code,
        "trace_payload": trace_payload,
        "qr_data_url": f"data:image/png;base64,{encoded}",
    }
