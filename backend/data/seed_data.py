"""Centralized synthetic Indian agricultural demonstration dataset for BioChain AI.

All records represent synthetic demonstration data centred around the
Karnal–Panipat–Kurukshetra agricultural belt (Haryana, India) for HP PowerLab 3.0 (HPRGE).
"""

import json
import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from models.entities import (
    AggregationCentre,
    CBGPlant,
    InventoryBatch,
    PlantSettings,
    ProcurementRun,
    Supplier,
    Vehicle,
    Village,
)
from utils.geo import haversine_km

SEED_METADATA = {
    "dataset_name": "Karnal-Panipat Synthetic Biomass Catchment (Demo)",
    "is_synthetic": True,
    "region": "Karnal, Haryana, India",
    "disclaimer": (
        "All geographical coordinates, supplier profiles, biomass quantities, pricing, "
        "and vehicle tracks are synthetic demonstration data created for HP PowerLab 3.0."
    ),
}

PLANT_DATA = {
    "plant_code": "CBG-HPRGE-01",
    "name": "HPRGE Karnal CBG Plant (Demo)",
    "region": "Karnal–Panipat Bio-Energy Belt, Haryana",
    "lat": 29.6857,
    "lng": 76.9905,
    "daily_demand_tonnes": 100.0,
    "storage_capacity_tonnes": 1200.0,
    "current_inventory_tonnes": 420.0,
    "target_gas_output_tpd": 12.5,
}

VILLAGES_RAW = [
    ("VLG-01", "Gharaunda", "Karnal", 29.5415, 76.9735, 860, "Paddy Straw", "Wheat Straw", 6.2, 1.5, 0.72),
    ("VLG-02", "Indri", "Karnal", 29.8780, 77.0580, 790, "Paddy Straw", "Wheat Straw", 6.0, 1.5, 0.70),
    ("VLG-03", "Nilokheri", "Karnal", 29.8325, 76.9255, 740, "Paddy Straw", "Wheat Straw", 5.9, 1.5, 0.68),
    ("VLG-04", "Taraori", "Karnal", 29.7960, 76.9390, 820, "Paddy Straw", "Wheat Straw", 6.3, 1.5, 0.74),
    ("VLG-05", "Nissing", "Karnal", 29.7010, 76.7620, 910, "Paddy Straw", "Wheat Straw", 6.4, 1.5, 0.71),
    ("VLG-06", "Assandh", "Karnal", 29.5170, 76.6050, 950, "Wheat Straw", "Paddy Straw", 5.4, 1.3, 0.66),
    ("VLG-07", "Kunjpura", "Karnal", 29.7260, 77.0780, 620, "Paddy Straw", "Wheat Straw", 5.8, 1.5, 0.69),
    ("VLG-08", "Madlauda", "Panipat", 29.4420, 76.8410, 690, "Wheat Straw", "Paddy Straw", 5.2, 1.3, 0.65),
    ("VLG-09", "Munak", "Karnal", 29.5380, 76.8350, 560, "Paddy Straw", "Wheat Straw", 5.7, 1.5, 0.64),
    ("VLG-10", "Jundla", "Karnal", 29.6340, 76.8420, 640, "Paddy Straw", "Wheat Straw", 6.0, 1.5, 0.70),
    ("VLG-11", "Ballah", "Karnal", 29.5890, 76.7420, 710, "Wheat Straw", "Paddy Straw", 5.3, 1.3, 0.67),
    ("VLG-12", "Nigdhu", "Karnal", 29.7680, 76.8240, 580, "Paddy Straw", "Wheat Straw", 5.6, 1.5, 0.63),
    ("VLG-13", "Barauta", "Karnal", 29.6620, 76.9120, 480, "Paddy Straw", "Wheat Straw", 5.8, 1.5, 0.68),
    ("VLG-14", "Kaimla", "Karnal", 29.5690, 77.0320, 530, "Wheat Straw", "Paddy Straw", 5.1, 1.3, 0.62),
    ("VLG-15", "Bhadson", "Karnal", 29.8210, 77.0890, 610, "Paddy Straw", "Wheat Straw", 5.9, 1.5, 0.66),
    ("VLG-16", "Ramba", "Karnal", 29.7610, 77.0180, 510, "Paddy Straw", "Wheat Straw", 6.1, 1.5, 0.71),
    ("VLG-17", "Kachhwa", "Karnal", 29.6980, 76.9240, 430, "Wheat Straw", "Paddy Straw", 5.0, 1.3, 0.60),
    ("VLG-18", "Shamgarh", "Karnal", 29.7490, 76.9560, 460, "Paddy Straw", "Wheat Straw", 5.7, 1.5, 0.67),
    ("VLG-19", "Padha", "Karnal", 29.5910, 76.8950, 390, "Wheat Straw", "Paddy Straw", 4.9, 1.3, 0.58),
    ("VLG-20", "Sandhir", "Karnal", 29.8110, 76.8680, 420, "Paddy Straw", "Wheat Straw", 5.5, 1.5, 0.61),
]

CENTRES_RAW = [
    ("AC-01", "Gharaunda Aggregation Hub", 29.5560, 76.9680, 350.0, 138.0, 145.0),
    ("AC-02", "Indri Biomass Depot", 29.8450, 77.0310, 300.0, 112.0, 155.0),
    ("AC-03", "Nilokheri Collection Centre", 29.7910, 76.8910, 280.0, 96.0, 150.0),
]

VEHICLES_RAW = [
    ("VEH-01", "16T Bale Carrier Truck", "HR-05-BG-4101", 16.0, 42.0, 650.0, "AC-01"),
    ("VEH-02", "16T Bale Carrier Truck", "HR-05-BG-4102", 16.0, 42.0, 650.0, "AC-02"),
    ("VEH-03", "20T High-Capacity Trailer", "HR-05-BG-4103", 20.0, 48.0, 800.0, "AC-01"),
    ("VEH-04", "12T Hydraulic Hyva", "HR-05-BG-4104", 12.0, 38.0, 520.0, "AC-03"),
    ("VEH-05", "12T Hydraulic Hyva", "HR-05-BG-4105", 12.0, 38.0, 520.0, "AC-02"),
    ("VEH-06", "14T Straw Compactor Truck", "HR-05-BG-4106", 14.0, 40.0, 580.0, "AC-03"),
    ("VEH-07", "10T Tractor-Trailer Unit", "HR-05-BG-4107", 10.0, 34.0, 420.0, "AC-01"),
    ("VEH-08", "10T Tractor-Trailer Unit", "HR-05-BG-4108", 10.0, 34.0, 420.0, "AC-03"),
    ("VEH-09", "18T Biomass Tipper", "HR-05-BG-4109", 18.0, 45.0, 720.0, "AC-02"),
    ("VEH-10", "15T Multi-Bale Carrier", "HR-05-BG-4110", 15.0, 41.0, 600.0, "AC-01"),
]

SUPPLIER_NAMES = [
    "Harpreet Singh Gill", "Kisan Ekta FPO Gharaunda", "Rajinder Kumar Sharma",
    "Gurmeet Singh Sandhu", "GreenHarvest Agro Co-op", "Suresh Pal Malik",
    "Balwinder Singh Virk", "Haryana Gramin Bio-Aggregators", "Mahender Singh Hooda",
    "Jasbir Singh Cheema", "Taraori Basmati Residue FPO", "Nissing Kisan Samiti",
    "Virender Singh Ahlawat", "Satpal Singh Brar", "Assandh Straw Collective",
    "Kuldeep Singh Randhawa", "Pawan Kumar Bansal", "Kunjpura Agro Enterprises",
    "Dharamvir Singh Kadian", "Anil Kumar Deswal", "Madlauda Bio-Energy Group",
    "Rameshwar Dayal", "Jagdish Singh Bajwa", "Karnal Rural Biomass Hub",
    "Narender Singh Tomar", "Mandeep Singh Grewal", "Jundla Farmer Producer Co.",
    "Om Prakash Chahal", "Sukhwinder Singh Aulakh", "Ballah Agri Residue Works",
    "Rakesh Kumar Gupta", "Paramjit Singh Sekhon", "Nigdhu Green Fuels",
    "Devender Singh Rathi", "Harbans Lal Verma", "Barauta Kisan Welfare Trust",
    "Amrik Singh Sidhu", "Sanjeev Kumar Goyal", "Kaimla Bio-Pellets & Straw",
    "Joginder Singh Mann", "Bhadson Progressive Farmers", "Ramba Agro Residue Mart",
    "Subhash Chander Saini", "Lakhwinder Singh Mann", "Kachhwa Agro Producers",
    "Shamgarh Kisan Co-op", "Krishan Kumar Dahiya", "Padha Bio-Supply Unit",
    "Tejinder Singh Kang", "Sandhir Rural Straw Guild",
]


def seed_database(db: Session) -> None:
    """Populate database if empty."""
    if db.query(CBGPlant).first() is not None:
        return

    rng = random.Random(42)

    plant = CBGPlant(**PLANT_DATA)
    db.add(plant)

    settings = PlantSettings(
        daily_demand_tonnes=100.0,
        storage_capacity_tonnes=1200.0,
        default_transport_rate_inr_per_km=42.0,
        max_acceptable_moisture_pct=18.0,
        min_acceptable_quality_score=70.0,
        min_acceptable_reliability_score=65.0,
        max_procurement_radius_km=45.0,
        low_stock_threshold_tonnes=250.0,
    )
    db.add(settings)

    villages: list[Village] = []
    for code, name, district, lat, lng, area_ha, p_crop, s_crop, yld, rpr, rec in VILLAGES_RAW:
        # Realistic seasonal collectible residue available per village (scaled for demo catchment)
        est_biomass = round(area_ha * yld * rpr * rec * 0.045, 1)
        hist_biomass = round(est_biomass * rng.uniform(0.92, 1.08), 1)
        dist = haversine_km(lat, lng, PLANT_DATA["lat"], PLANT_DATA["lng"])
        v = Village(
            village_code=code,
            name=name,
            district=district,
            lat=lat,
            lng=lng,
            cultivated_area_ha=float(area_ha),
            primary_crop=p_crop,
            secondary_crop=s_crop,
            expected_yield_t_per_ha=yld,
            residue_to_product_ratio=rpr,
            recoverable_pct=rec,
            estimated_biomass_tonnes=est_biomass,
            historical_biomass_tonnes=hist_biomass,
            distance_to_plant_km=dist,
        )
        db.add(v)
        villages.append(v)

    db.flush()

    centre_lookup = {}
    for code, name, lat, lng, cap, stock, op_cost in CENTRES_RAW:
        dist = haversine_km(lat, lng, PLANT_DATA["lat"], PLANT_DATA["lng"])
        c = AggregationCentre(
            centre_code=code,
            name=name,
            lat=lat,
            lng=lng,
            storage_capacity_tonnes=cap,
            current_stock_tonnes=stock,
            operating_cost_per_tonne_inr=op_cost,
            distance_to_plant_km=dist,
        )
        db.add(c)
        centre_lookup[code] = c

    for code, v_type, reg, cap, rate, fixed_c, base_code in VEHICLES_RAW:
        centre = centre_lookup[base_code]
        veh = Vehicle(
            vehicle_code=code,
            vehicle_type=v_type,
            registration_no=reg,
            capacity_tonnes=cap,
            rate_per_km_inr=rate,
            fixed_trip_cost_inr=fixed_c,
            base_centre_code=base_code,
            lat=centre.lat + rng.uniform(-0.008, 0.008),
            lng=centre.lng + rng.uniform(-0.008, 0.008),
            is_active=True,
        )
        db.add(veh)

    # Create 50 suppliers across the 20 villages with realistic tiered reliability profiles:
    # ~24 Highly Reliable, ~16 Moderately Reliable, ~10 High Risk (including some cheap but risky!)
    suppliers: list[Supplier] = []
    for idx in range(50):
        village = villages[idx % len(villages)]
        sup_code = f"SUP-{idx + 1:03d}"
        name = SUPPLIER_NAMES[idx]

        # Alternate crop types realistically weighted by village primary crop
        if idx % 3 == 0:
            biomass_type = village.secondary_crop
        else:
            biomass_type = village.primary_crop

        # Assign reliability archetype deterministically so demo has clear tiers
        tier_roll = idx % 10
        if tier_roll in (0, 1, 2, 3, 4):  # 50% Highly Reliable
            hist_deliv = rng.randint(36, 55)
            on_time = int(hist_deliv * rng.uniform(0.88, 0.98))
            rejected = rng.randint(0, 1)
            delayed = max(0, hist_deliv - on_time - rejected)
            quality = round(rng.uniform(83.0, 96.0), 1)
            moisture = round(rng.uniform(11.0, 15.5), 1)
            consistency = round(rng.uniform(0.86, 0.97), 2)
            avg_delay = round(rng.uniform(0.5, 2.2), 1)
            price = round(rng.uniform(2100.0, 2480.0), 0)
            avail_qty = round(rng.uniform(22.0, 48.0), 1)
            is_verified = True
        elif tier_roll in (5, 6, 7):  # 30% Moderately Reliable
            hist_deliv = rng.randint(25, 45)
            on_time = int(hist_deliv * rng.uniform(0.66, 0.80))
            rejected = rng.randint(1, 3)
            delayed = max(0, hist_deliv - on_time - rejected)
            quality = round(rng.uniform(70.0, 82.0), 1)
            moisture = round(rng.uniform(15.0, 19.0), 1)
            consistency = round(rng.uniform(0.68, 0.82), 2)
            avg_delay = round(rng.uniform(2.5, 5.5), 1)
            price = round(rng.uniform(1920.0, 2260.0), 0)
            avail_qty = round(rng.uniform(16.0, 36.0), 1)
            is_verified = True
        else:  # 20% High Risk (deliberately includes cheap low-price suppliers!)
            hist_deliv = rng.randint(18, 38)
            on_time = int(hist_deliv * rng.uniform(0.35, 0.56))
            rejected = rng.randint(3, 7)
            delayed = max(0, hist_deliv - on_time - rejected)
            quality = round(rng.uniform(50.0, 67.0), 1)
            moisture = round(rng.uniform(19.5, 25.5), 1)
            consistency = round(rng.uniform(0.42, 0.62), 2)
            avg_delay = round(rng.uniform(6.0, 14.0), 1)
            # Cheap price trap! Demonstrates why cheapest-first fails quality/reliability
            price = round(rng.uniform(1680.0, 1940.0), 0)
            avail_qty = round(rng.uniform(14.0, 34.0), 1)
            is_verified = rng.choice([True, False])

        # Slight geo jitter around village centroid
        s_lat = round(village.lat + rng.uniform(-0.018, 0.018), 5)
        s_lng = round(village.lng + rng.uniform(-0.018, 0.018), 5)
        dist_km = haversine_km(s_lat, s_lng, PLANT_DATA["lat"], PLANT_DATA["lng"])
        verified_qty = round(avail_qty * (0.92 if is_verified else 0.55), 1)

        sup = Supplier(
            supplier_code=sup_code,
            name=name,
            village_id=village.id,
            village_name=village.name,
            biomass_type=biomass_type,
            available_quantity_tonnes=avail_qty,
            verified_quantity_tonnes=verified_qty,
            price_per_tonne_inr=price,
            avg_moisture_pct=moisture,
            quality_score=quality,
            historical_deliveries=hist_deliv,
            on_time_deliveries=on_time,
            delayed_deliveries=delayed,
            rejected_deliveries=rejected,
            supply_consistency=consistency,
            avg_delivery_delay_hrs=avg_delay,
            lat=s_lat,
            lng=s_lng,
            distance_to_plant_km=dist_km,
            is_available=True,
            is_verified=is_verified,
        )
        db.add(sup)
        suppliers.append(sup)

    db.flush()

    # Seed initial Inventory Batches summing to 420.0 tonnes
    batch_specs = [
        ("BCH-2026-001", suppliers[0], "Paddy Straw", 78.0, "Yard A – Covered Shed", 13.2, 1.4, "Approved", 3),
        ("BCH-2026-002", suppliers[1], "Paddy Straw", 64.0, "Yard A – Covered Shed", 14.1, 1.8, "Approved", 5),
        ("BCH-2026-003", suppliers[2], "Wheat Straw", 82.0, "Yard B – Bale Silo", 11.8, 1.1, "Approved", 7),
        ("BCH-2026-004", suppliers[5], "Wheat Straw", 56.0, "Yard B – Bale Silo", 12.6, 1.5, "Approved", 11),
        ("BCH-2026-005", suppliers[6], "Paddy Straw", 52.0, "Yard C – Open Stack", 17.4, 3.2, "Conditional", 16),
        ("BCH-2026-006", suppliers[10], "Paddy Straw", 48.0, "Yard C – Open Stack", 18.8, 3.9, "Conditional", 21),
        ("BCH-2026-007", suppliers[8], "Wheat Straw", 40.0, "Quarantine Bay D", 22.4, 5.8, "Rejected", 26),
    ]
    now = datetime.utcnow()
    for b_code, sup, b_type, qty, zone, moist, contam, status, age in batch_specs:
        db.add(
            InventoryBatch(
                batch_code=b_code,
                supplier_code=sup.supplier_code,
                supplier_name=sup.name,
                biomass_type=b_type,
                quantity_tonnes=qty,
                storage_zone=zone,
                moisture_pct=moist,
                contamination_pct=contam,
                quality_status=status,
                age_days=age,
                received_at=now - timedelta(days=age),
                notes=f"Demo batch from {sup.village_name} ({sup.supplier_code})",
            )
        )

    db.commit()


def reset_database(db: Session) -> None:
    """Clear all tables and re-seed fresh demonstration data."""
    db.query(ProcurementRun).delete()
    db.query(InventoryBatch).delete()
    db.query(Vehicle).delete()
    db.query(AggregationCentre).delete()
    db.query(Supplier).delete()
    db.query(Village).delete()
    db.query(PlantSettings).delete()
    db.query(CBGPlant).delete()
    db.commit()
    seed_database(db)
