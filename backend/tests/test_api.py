"""End-to-end API and engine verification suite for BioChain AI backend."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

os.environ["DATABASE_URL"] = "sqlite:///./test_biochain.db"

from main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    db_file = Path("test_biochain.db")
    if db_file.exists():
        db_file.unlink()
    with TestClient(app) as c:
        yield c
    if db_file.exists():
        db_file.unlink()


def test_health_and_dashboard(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    dash = client.get("/api/dashboard/overview")
    assert dash.status_code == 200
    data = dash.json()
    assert data["kpis"]["daily_plant_demand_tonnes"] == 100.0
    assert data["kpis"]["total_suppliers_count"] == 50
    assert len(data["charts"]["biomass_by_village"]) == 20


def test_map_filters(client: TestClient):
    res = client.get("/api/map/network?crop_type=Paddy%20Straw&min_quantity=20&max_distance_km=40&availability=available")
    assert res.status_code == 200
    data = res.json()
    assert len(data["villages"]) == 20
    assert len(data["centres"]) == 3
    for s in data["suppliers"]:
        assert s["biomass_type"] == "Paddy Straw"
        assert s["available_quantity_tonnes"] >= 20
        assert s["distance_to_plant_km"] <= 40


def test_crop_residue_prediction(client: TestClient):
    res1 = client.post("/api/forecasting/predict", json={
        "village_name": "Gharaunda",
        "crop_type": "Paddy Straw",
        "cultivated_area": 860,
        "area_unit": "hectares",
        "expected_yield_t_per_ha": 6.2,
        "residue_to_product_ratio": 1.5,
        "recoverable_pct": 72,
        "harvesting_period": "Kharif Peak (Oct-Nov)",
    })
    assert res1.status_code == 200
    d1 = res1.json()
    assert d1["is_simulated"] is True
    assert abs(d1["baseline_formula_tonnes"] - (860 * 6.2 * 1.5 * 0.72)) < 0.2
    assert len(d1["village_predictions"]) == 20

    # Changing inputs changes predictions
    res2 = client.post("/api/forecasting/predict", json={
        "village_name": "Gharaunda",
        "crop_type": "Paddy Straw",
        "cultivated_area": 1200,
        "area_unit": "hectares",
        "expected_yield_t_per_ha": 6.5,
        "residue_to_product_ratio": 1.5,
        "recoverable_pct": 75,
        "harvesting_period": "Kharif Peak (Oct-Nov)",
    })
    assert res2.status_code == 200
    assert res2.json()["predicted_biomass_tonnes"] > d1["predicted_biomass_tonnes"]


def test_supplier_reliability_and_procurement(client: TestClient):
    sup_res = client.get("/api/suppliers")
    assert sup_res.status_code == 200
    sups = sup_res.json()
    assert len(sups["suppliers"]) == 50
    classes = {s["risk_classification"] for s in sups["suppliers"]}
    assert "Highly Reliable" in classes
    assert "High Risk" in classes

    # Optimize 100 tonnes demand
    proc_res = client.post("/api/procurement/optimize", json={
        "required_quantity_tonnes": 100,
        "max_budget_inr": 340000,
        "max_radius_km": 45,
        "preferred_crop": "All",
        "min_quality_score": 70,
        "min_reliability_score": 65,
        "delivery_deadline_hrs": 24,
        "exclude_high_risk": True,
        "save_plan": True,
    })
    assert proc_res.status_code == 200
    p = proc_res.json()
    assert p["is_feasible"] is True
    assert p["optimized_plan"]["total_allocated_tonnes"] == pytest.approx(100.0, abs=0.5)
    assert p["optimized_plan"]["weighted_reliability_score"] > p["cheapest_first_baseline"]["weighted_reliability_score"]


def test_aggregation_and_routes(client: TestClient):
    agg_res = client.post("/api/aggregation/recommend", json={"num_centres": 4})
    assert agg_res.status_code == 200
    agg = agg_res.json()
    assert len(agg["existing_centres"]) == 3
    assert len(agg["recommended_configuration"]["recommended_centres"]) == 4

    route_res = client.post("/api/routes/optimize", json={"route_via_aggregation_centre": True, "use_latest_procurement": True})
    assert route_res.status_code == 200
    r = route_res.json()
    assert r["vehicles_dispatched"] >= 1
    assert r["total_pickup_tonnes"] == pytest.approx(100.0, abs=0.5)


def test_digital_twin_all_scenarios(client: TestClient):
    for scen in ["baseline", "availability_drop_20", "transport_cost_up_15", "major_supplier_unavailable", "demand_increase_30"]:
        res = client.post("/api/digital-twin/simulate", json={"scenario_id": scen})
        assert res.status_code == 200
        d = res.json()
        assert d["is_simulated"] is True
        comp = d["comparison"]
        if scen == "availability_drop_20":
            assert comp["simulated_supply_tonnes"] < comp["original_supply_tonnes"]
        elif scen == "transport_cost_up_15":
            assert comp["simulated_transport_cost_inr"] > comp["original_transport_cost_inr"]
        elif scen == "demand_increase_30":
            assert comp["simulated_required_tonnes"] == pytest.approx(comp["original_required_tonnes"] * 1.3, abs=0.5)


def test_inventory_persistence_and_qr(client: TestClient):
    create_res = client.post("/api/inventory", json={
        "supplier_code": "SUP-001",
        "biomass_type": "Paddy Straw",
        "quantity_tonnes": 25.0,
        "storage_zone": "Yard A – Covered Shed",
        "moisture_pct": 13.5,
        "contamination_pct": 1.2,
    })
    assert create_res.status_code == 200
    batch_code = create_res.json()["batch"]["batch_code"]

    qr_res = client.get(f"/api/inventory/{batch_code}/qr")
    assert qr_res.status_code == 200
    assert qr_res.json()["qr_data_url"].startswith("data:image/png;base64,")

    upd_res = client.patch(f"/api/inventory/{batch_code}", json={"quantity_delta_tonnes": -5.0})
    assert upd_res.status_code == 200
    assert upd_res.json()["batch"]["quantity_tonnes"] == 20.0


def test_shortages_and_analytics(client: TestClient):
    short_res = client.post("/api/shortages/analyze", json={
        "daily_demand_tonnes": 100.0,
        "expected_supply_pct": 72.0,
        "horizon_days": 7,
    })
    assert short_res.status_code == 200
    s = short_res.json()
    assert s["summary"]["potential_shortage_tonnes"] > 0

    perf_res = client.get("/api/analytics/performance")
    assert perf_res.status_code == 200
    assert perf_res.json()["is_dynamically_calculated"] is True
