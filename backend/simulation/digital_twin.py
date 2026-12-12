"""Feature 3: Biomass Digital Twin – What-If Simulation Engine."""

from copy import deepcopy
from typing import Any

from optimization.procurement_optimizer import run_procurement_optimization
from optimization.route_optimizer import optimize_collection_routes

SCENARIO_DEFINITIONS = {
    "baseline": {
        "id": "baseline",
        "title": "Baseline Operating State",
        "description": "Standard demonstration state using current supplier capacities, transport rates, and plant demand.",
    },
    "availability_drop_20": {
        "id": "availability_drop_20",
        "title": "Scenario 1: Biomass Availability Decreases by 20%",
        "description": "Simulates weather/harvest disruption reducing all supplier available biomass by 20%.",
    },
    "transport_cost_up_15": {
        "id": "transport_cost_up_15",
        "title": "Scenario 2: Transportation Cost Increases by 15%",
        "description": "Simulates diesel/freight rate surge raising transport costs by 15% and shifting optimal suppliers.",
    },
    "major_supplier_unavailable": {
        "id": "major_supplier_unavailable",
        "title": "Scenario 3: Major Supplier Becomes Unavailable",
        "description": "Removes the top-allocated primary supplier capacity and activates alternative reliable suppliers.",
    },
    "demand_increase_30": {
        "id": "demand_increase_30",
        "title": "Scenario 4: Plant Demand Increases by 30%",
        "description": "Simulates CBG plant throughput expansion raising daily biomass requirement by 30%.",
    },
}


def run_digital_twin_simulation(
    scenario_id: str,
    evaluated_suppliers: list[dict[str, Any]],
    villages: list[Any],
    centres: list[Any],
    vehicles: list[Any],
    plant: Any,
    settings: Any,
    target_supplier_code: str | None = None,
    custom_demand_tonnes: float | None = None,
) -> dict[str, Any]:
    """Execute baseline and scenario procurement + routing simulations on the shared dataset."""
    base_demand = float(custom_demand_tonnes if custom_demand_tonnes is not None else plant.daily_demand_tonnes)
    base_rate = float(settings.default_transport_rate_inr_per_km)
    min_qual = float(settings.min_acceptable_quality_score)
    min_rel = float(settings.min_acceptable_reliability_score)
    max_rad = float(settings.max_procurement_radius_km)

    # 1. Run Baseline Optimization & Routing
    base_proc = run_procurement_optimization(
        evaluated_suppliers=evaluated_suppliers,
        required_quantity_tonnes=base_demand,
        max_budget_inr=base_demand * 3400.0,
        max_radius_km=max_rad,
        preferred_crop="All",
        min_quality_score=min_qual,
        min_reliability_score=min_rel,
        delivery_deadline_hrs=24.0,
        transport_rate_per_km_inr=base_rate,
        exclude_high_risk=True,
    )
    base_routes = optimize_collection_routes(
        allocations=base_proc["optimized_plan"]["allocations"],
        vehicles=vehicles,
        centres=centres,
        plant=plant,
        route_via_aggregation_centre=True,
        transport_cost_multiplier=1.0,
    )

    # 2. Configure Scenario Perturbations
    sim_suppliers = deepcopy(evaluated_suppliers)
    sim_demand = base_demand
    sim_rate = base_rate
    sim_transport_mult = 1.0
    disabled_code: str | None = None

    if scenario_id == "availability_drop_20":
        for s in sim_suppliers:
            s["available_quantity_tonnes"] = round(s["available_quantity_tonnes"] * 0.80, 1)
            s["verified_quantity_tonnes"] = round(s["verified_quantity_tonnes"] * 0.80, 1)
    elif scenario_id == "transport_cost_up_15":
        sim_rate = round(base_rate * 1.15, 2)
        sim_transport_mult = 1.15
    elif scenario_id == "major_supplier_unavailable":
        if target_supplier_code:
            disabled_code = target_supplier_code
        elif base_proc["optimized_plan"]["allocations"]:
            disabled_code = base_proc["optimized_plan"]["allocations"][0]["supplier_code"]
        else:
            disabled_code = sim_suppliers[0]["supplier_code"]
        for s in sim_suppliers:
            if s["supplier_code"] == disabled_code:
                s["is_available"] = False
                s["available_quantity_tonnes"] = 0.0
                s["verified_quantity_tonnes"] = 0.0
                s["risk_reasons"] = ["Simulated Major Disruption: Supplier Unavailable"]
    elif scenario_id == "demand_increase_30":
        sim_demand = round(base_demand * 1.30, 1)

    # 3. Run Scenario Optimization & Routing
    if scenario_id == "baseline":
        sim_proc = base_proc
        sim_routes = base_routes
    else:
        sim_proc = run_procurement_optimization(
            evaluated_suppliers=sim_suppliers,
            required_quantity_tonnes=sim_demand,
            max_budget_inr=sim_demand * 4200.0,  # allow realistic expansion budget to inspect cost delta
            max_radius_km=max_rad,
            preferred_crop="All",
            min_quality_score=min_qual,
            min_reliability_score=min_rel,
            delivery_deadline_hrs=24.0,
            transport_rate_per_km_inr=sim_rate,
            exclude_high_risk=True,
        )
        sim_routes = optimize_collection_routes(
            allocations=sim_proc["optimized_plan"]["allocations"],
            vehicles=vehicles,
            centres=centres,
            plant=plant,
            route_via_aggregation_centre=True,
            transport_cost_multiplier=sim_transport_mult,
        )

    # 4. Compute Before vs After Comparison
    base_total_supply = round(sum(s["available_quantity_tonnes"] for s in evaluated_suppliers if s["is_available"]), 1)
    sim_total_supply = round(sum(s["available_quantity_tonnes"] for s in sim_suppliers if s["is_available"]), 1)

    base_opt = base_proc["optimized_plan"]
    sim_opt = sim_proc["optimized_plan"]

    # Calculate true transport cost from route optimizer + procurement cost
    base_trans_cost = base_routes["estimated_transport_cost_inr"] if base_routes["routes"] else base_opt["transport_cost_inr"]
    sim_trans_cost = sim_routes["estimated_transport_cost_inr"] if sim_routes["routes"] else sim_opt["transport_cost_inr"]

    base_total_cost = round(base_opt["procurement_cost_inr"] + base_trans_cost, 2)
    sim_total_cost = round(sim_opt["procurement_cost_inr"] + sim_trans_cost, 2)

    # Identify newly added suppliers vs removed suppliers
    base_codes = {a["supplier_code"] for a in base_opt["allocations"]}
    sim_codes = {a["supplier_code"] for a in sim_opt["allocations"]}
    added_codes = sim_codes - base_codes
    removed_codes = base_codes - sim_codes

    new_recommendations = [
        a for a in sim_opt["allocations"] if a["supplier_code"] in added_codes
    ]

    # Build map visual markers & status colors:
    # green = normal / reliable / selected, yellow = potential risk, red = unavailable / shortage
    sim_alloc_map = {a["supplier_code"]: a["allocated_tonnes"] for a in sim_opt["allocations"]}
    supplier_nodes = []
    for s in sim_suppliers:
        if not s["is_available"] or s["available_quantity_tonnes"] <= 0:
            marker_color = "red"
            status_label = "Unavailable / Disrupted"
        elif s["risk_classification"] == "High Risk" or s["risk_classification"] == "Moderately Reliable":
            marker_color = "yellow"
            status_label = f"Potential Risk ({s['risk_classification']})"
        else:
            marker_color = "green"
            status_label = "Normal / Highly Reliable"

        supplier_nodes.append({
            "supplier_code": s["supplier_code"],
            "name": s["name"],
            "village_name": s["village_name"],
            "biomass_type": s["biomass_type"],
            "available_quantity_tonnes": s["available_quantity_tonnes"],
            "allocated_tonnes": sim_alloc_map.get(s["supplier_code"], 0.0),
            "price_per_tonne_inr": s["price_per_tonne_inr"],
            "quality_score": s["quality_score"],
            "reliability_score": s["reliability_score"],
            "risk_classification": s["risk_classification"],
            "lat": s["lat"],
            "lng": s["lng"],
            "marker_color": marker_color,
            "status_label": status_label,
            "is_newly_recommended": s["supplier_code"] in added_codes,
        })

    # Village supply summary & shortage zone detection
    village_nodes = []
    for v in villages:
        v_sups = [s for s in sim_suppliers if s["village_id"] == v.id]
        v_avail = round(sum(s["available_quantity_tonnes"] for s in v_sups), 1)
        high_risk_cnt = sum(1 for s in v_sups if not s["is_available"] or s["risk_classification"] == "High Risk")
        is_shortage_zone = v_avail < 35.0 or high_risk_cnt >= 2 or (scenario_id == "availability_drop_20" and v_avail < 45.0)
        village_nodes.append({
            "village_code": v.village_code,
            "name": v.name,
            "lat": v.lat,
            "lng": v.lng,
            "available_biomass_tonnes": v_avail,
            "suppliers_count": len(v_sups),
            "is_shortage_zone": is_shortage_zone,
        })

    # Simulated vehicle states (positioned along routes with simulated movement note)
    route_by_veh = {r["vehicle_code"]: r for r in sim_routes["routes"]}
    vehicle_nodes = []
    for v in vehicles:
        r = route_by_veh.get(v.vehicle_code)
        vehicle_nodes.append({
            "vehicle_code": v.vehicle_code,
            "vehicle_type": v.vehicle_type,
            "capacity_tonnes": v.capacity_tonnes,
            "status": "In Transit (Simulated)" if r else "Standby at Hub",
            "load_tonnes": r["load_tonnes"] if r else 0.0,
            "utilization_pct": r["utilization_pct"] if r else 0.0,
            "lat": v.lat,
            "lng": v.lng,
            "waypoints": r["waypoints"] if r else [],
        })

    return {
        "is_simulated": True,
        "simulation_disclaimer": (
            "Digital Twin outputs and vehicle movements are simulated from synthetic demonstration data."
        ),
        "scenario": SCENARIO_DEFINITIONS.get(scenario_id, SCENARIO_DEFINITIONS["baseline"]),
        "available_scenarios": list(SCENARIO_DEFINITIONS.values()),
        "disabled_supplier_code": disabled_code,
        "comparison": {
            "original_supply_tonnes": base_total_supply,
            "simulated_supply_tonnes": sim_total_supply,
            "original_required_tonnes": base_demand,
            "simulated_required_tonnes": sim_demand,
            "original_shortage_tonnes": base_opt["unmet_demand_tonnes"],
            "simulated_shortage_tonnes": sim_opt["unmet_demand_tonnes"],
            "original_procurement_cost_inr": base_opt["procurement_cost_inr"],
            "simulated_procurement_cost_inr": sim_opt["procurement_cost_inr"],
            "original_transport_cost_inr": round(base_trans_cost, 2),
            "simulated_transport_cost_inr": round(sim_trans_cost, 2),
            "original_total_cost_inr": base_total_cost,
            "simulated_total_cost_inr": sim_total_cost,
            "original_fulfilment_pct": base_opt["demand_fulfilment_pct"],
            "simulated_fulfilment_pct": sim_opt["demand_fulfilment_pct"],
            "original_vehicle_utilization_pct": base_routes["avg_vehicle_utilization_pct"],
            "simulated_vehicle_utilization_pct": sim_routes["avg_vehicle_utilization_pct"],
            "original_route_distance_km": base_routes["total_route_distance_km"],
            "simulated_route_distance_km": sim_routes["total_route_distance_km"],
            "original_selected_suppliers_count": base_opt["selected_suppliers_count"],
            "simulated_selected_suppliers_count": sim_opt["selected_suppliers_count"],
        },
        "revised_plan": sim_proc["optimized_plan"],
        "revised_routes": sim_routes,
        "new_recommendations": new_recommendations,
        "removed_supplier_codes": sorted(removed_codes),
        "network_map": {
            "plant": {
                "plant_code": plant.plant_code,
                "name": plant.name,
                "lat": plant.lat,
                "lng": plant.lng,
                "daily_demand_tonnes": sim_demand,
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
                }
                for c in centres
            ],
            "villages": village_nodes,
            "suppliers": supplier_nodes,
            "vehicles": vehicle_nodes,
        },
    }
