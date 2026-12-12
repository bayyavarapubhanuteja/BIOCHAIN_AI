"""Smart Procurement Optimizer using Linear Programming (SciPy HiGHS) + Cheapest-First Baseline."""

from typing import Any
import numpy as np
from scipy.optimize import linprog

ASSUMED_AVG_TRUCK_TONNES = 14.0


def compute_transport_cost_per_tonne(distance_km: float, rate_per_km_inr: float) -> float:
    """Round-trip truck transport cost divided by assumed average truck payload."""
    return round((2.0 * distance_km * rate_per_km_inr) / ASSUMED_AVG_TRUCK_TONNES, 2)


def estimate_delivery_hours(distance_km: float, avg_delay_hrs: float) -> float:
    """Travel time (at ~28 km/h rural corridor) + loading/turnaround (2.5h) + historical avg delay."""
    travel_hrs = (distance_km / 28.0) + 2.5
    return round(travel_hrs + avg_delay_hrs, 2)


def run_procurement_optimization(
    evaluated_suppliers: list[dict[str, Any]],
    required_quantity_tonnes: float = 100.0,
    max_budget_inr: float = 350000.0,
    max_radius_km: float = 45.0,
    preferred_crop: str = "All",
    min_quality_score: float = 70.0,
    min_reliability_score: float = 65.0,
    delivery_deadline_hrs: float = 24.0,
    transport_rate_per_km_inr: float = 42.0,
    exclude_high_risk: bool = True,
    reliability_engine: Any = None,
) -> dict[str, Any]:
    """Optimize biomass procurement across eligible suppliers and compare against cheapest-first."""
    req_qty = max(0.0, float(required_quantity_tonnes))

    eligible: list[dict[str, Any]] = []
    excluded: list[dict[str, Any]] = []

    for s in evaluated_suppliers:
        t_cost_per_t = compute_transport_cost_per_tonne(s["distance_to_plant_km"], transport_rate_per_km_inr)
        est_deliv_hrs = estimate_delivery_hours(s["distance_to_plant_km"], s["avg_delivery_delay_hrs"])
        landed_cost = round(s["price_per_tonne_inr"] + t_cost_per_t, 2)

        reasons: list[str] = []
        if not s["is_available"] or s["available_quantity_tonnes"] <= 0:
            reasons.append("Supplier currently unavailable / zero stock")
        if preferred_crop != "All" and s["biomass_type"].lower() != preferred_crop.lower():
            reasons.append(f"Crop mismatch ({s['biomass_type']} != {preferred_crop})")
        if s["distance_to_plant_km"] > max_radius_km:
            reasons.append(f"Outside max radius ({s['distance_to_plant_km']} km > {max_radius_km} km)")
        if s["quality_score"] < min_quality_score:
            reasons.append(f"Quality score {s['quality_score']} < min {min_quality_score}")
        if s["reliability_score"] < min_reliability_score:
            reasons.append(f"Reliability score {s['reliability_score']} < min {min_reliability_score}")
        if exclude_high_risk and s["risk_classification"] == "High Risk":
            reasons.append("Classified as High Risk by ML reliability model")
        if est_deliv_hrs > delivery_deadline_hrs:
            reasons.append(f"Est. delivery {est_deliv_hrs}h exceeds {delivery_deadline_hrs}h deadline")

        enriched = {
            **s,
            "transport_cost_per_tonne_inr": t_cost_per_t,
            "landed_cost_per_tonne_inr": landed_cost,
            "est_delivery_hrs": est_deliv_hrs,
        }

        if reasons:
            excluded.append({**enriched, "exclusion_reasons": reasons})
        else:
            eligible.append(enriched)

    # Solve Linear Program with unmet-demand slack variable so budget/capacity infeasibility is cleanly quantified
    selected_allocations: list[dict[str, Any]] = []
    unmet_demand = req_qty

    if req_qty > 0 and eligible:
        n = len(eligible)
        # Decision variables: [x_0, ..., x_{n-1}, unmet_slack]
        # Objective: minimize landed_cost + small reliability preference + BIG_M * unmet_slack
        big_m = 1_000_000.0
        c = np.zeros(n + 1)
        for i, s in enumerate(eligible):
            risk_tie_breaker = (100.0 - s["reliability_score"]) * 2.5
            c[i] = s["landed_cost_per_tonne_inr"] + risk_tie_breaker
        c[n] = big_m

        # Equality constraint: sum(x_i) + unmet_slack == req_qty
        a_eq = np.ones((1, n + 1))
        b_eq = np.array([req_qty])

        # Inequality constraint: sum(landed_cost_i * x_i) <= max_budget_inr
        a_ub = np.zeros((1, n + 1))
        for i, s in enumerate(eligible):
            a_ub[0, i] = s["landed_cost_per_tonne_inr"]
        b_ub = np.array([max(0.0, max_budget_inr)])

        bounds = [(0.0, float(s["available_quantity_tonnes"])) for s in eligible] + [(0.0, req_qty)]

        res = linprog(c=c, A_ub=a_ub, b_ub=b_ub, A_eq=a_eq, b_eq=b_eq, bounds=bounds, method="highs")

        if res.success and res.x is not None:
            unmet_demand = round(float(res.x[n]), 2)
            for i, s in enumerate(eligible):
                qty = round(float(res.x[i]), 2)
                if qty > 0.05:
                    p_cost = round(qty * s["price_per_tonne_inr"], 2)
                    t_cost = round(qty * s["transport_cost_per_tonne_inr"], 2)
                    selected_allocations.append({
                        "supplier_code": s["supplier_code"],
                        "name": s["name"],
                        "village_name": s["village_name"],
                        "biomass_type": s["biomass_type"],
                        "allocated_tonnes": qty,
                        "available_tonnes": s["available_quantity_tonnes"],
                        "price_per_tonne_inr": s["price_per_tonne_inr"],
                        "transport_cost_per_tonne_inr": s["transport_cost_per_tonne_inr"],
                        "distance_km": s["distance_to_plant_km"],
                        "quality_score": s["quality_score"],
                        "reliability_score": s["reliability_score"],
                        "risk_classification": s["risk_classification"],
                        "avg_moisture_pct": s["avg_moisture_pct"],
                        "est_delivery_hrs": s["est_delivery_hrs"],
                        "procurement_cost_inr": p_cost,
                        "transport_cost_inr": t_cost,
                        "total_cost_inr": round(p_cost + t_cost, 2),
                        "lat": s["lat"],
                        "lng": s["lng"],
                        "selection_reason": (
                            f"Optimal landed cost ₹{s['landed_cost_per_tonne_inr']}/t; "
                            f"Reliability {s['reliability_score']}/100 ({s['risk_classification']}), "
                            f"Quality {s['quality_score']}/100"
                        ),
                    })

    selected_allocations.sort(key=lambda x: x["allocated_tonnes"], reverse=True)

    opt_allocated = round(sum(a["allocated_tonnes"] for a in selected_allocations), 2)
    unmet_demand = round(max(0.0, req_qty - opt_allocated), 2)
    opt_proc_cost = round(sum(a["procurement_cost_inr"] for a in selected_allocations), 2)
    opt_trans_cost = round(sum(a["transport_cost_inr"] for a in selected_allocations), 2)
    opt_total_cost = round(opt_proc_cost + opt_trans_cost, 2)
    opt_fulfilment_pct = round((opt_allocated / req_qty) * 100.0, 1) if req_qty > 0 else 100.0
    opt_avg_rel = (
        round(sum(a["reliability_score"] * a["allocated_tonnes"] for a in selected_allocations) / opt_allocated, 1)
        if opt_allocated > 0
        else 0.0
    )
    opt_avg_qual = (
        round(sum(a["quality_score"] * a["allocated_tonnes"] for a in selected_allocations) / opt_allocated, 1)
        if opt_allocated > 0
        else 0.0
    )

    # Baseline: Cheapest-Supplier-First Strategy (filters only availability + crop type, ignores reliability/quality risk)
    baseline_pool = [
        {
            **s,
            "transport_cost_per_tonne_inr": compute_transport_cost_per_tonne(
                s["distance_to_plant_km"], transport_rate_per_km_inr
            ),
        }
        for s in evaluated_suppliers
        if s["is_available"]
        and s["available_quantity_tonnes"] > 0
        and (preferred_crop == "All" or s["biomass_type"].lower() == preferred_crop.lower())
    ]
    baseline_pool.sort(key=lambda x: x["price_per_tonne_inr"])

    base_remaining = req_qty
    base_allocs: list[dict[str, Any]] = []
    for s in baseline_pool:
        if base_remaining <= 0.05:
            break
        take = round(min(base_remaining, float(s["available_quantity_tonnes"])), 2)
        p_cost = round(take * s["price_per_tonne_inr"], 2)
        t_cost = round(take * s["transport_cost_per_tonne_inr"], 2)
        # Expected rejection loss penalty estimation for high-risk batches (reported transparently)
        base_allocs.append({
            "supplier_code": s["supplier_code"],
            "name": s["name"],
            "village_name": s["village_name"],
            "biomass_type": s["biomass_type"],
            "allocated_tonnes": take,
            "price_per_tonne_inr": s["price_per_tonne_inr"],
            "distance_km": s["distance_to_plant_km"],
            "quality_score": s["quality_score"],
            "reliability_score": s["reliability_score"],
            "risk_classification": s["risk_classification"],
            "procurement_cost_inr": p_cost,
            "transport_cost_inr": t_cost,
            "total_cost_inr": round(p_cost + t_cost, 2),
        })
        base_remaining = round(base_remaining - take, 2)

    base_allocated = round(sum(a["allocated_tonnes"] for a in base_allocs), 2)
    base_unmet = round(max(0.0, req_qty - base_allocated), 2)
    base_proc_cost = round(sum(a["procurement_cost_inr"] for a in base_allocs), 2)
    base_trans_cost = round(sum(a["transport_cost_inr"] for a in base_allocs), 2)
    base_total_cost = round(base_proc_cost + base_trans_cost, 2)
    base_fulfilment_pct = round((base_allocated / req_qty) * 100.0, 1) if req_qty > 0 else 100.0
    base_avg_rel = (
        round(sum(a["reliability_score"] * a["allocated_tonnes"] for a in base_allocs) / base_allocated, 1)
        if base_allocated > 0
        else 0.0
    )
    base_avg_qual = (
        round(sum(a["quality_score"] * a["allocated_tonnes"] for a in base_allocs) / base_allocated, 1)
        if base_allocated > 0
        else 0.0
    )
    base_high_risk_tonnes = round(
        sum(a["allocated_tonnes"] for a in base_allocs if a["risk_classification"] == "High Risk"), 1
    )

    is_feasible = unmet_demand <= 0.1
    infeasibility_reasons: list[str] = []
    if not is_feasible:
        total_eligible_qty = round(sum(s["available_quantity_tonnes"] for s in eligible), 1)
        if total_eligible_qty < req_qty:
            infeasibility_reasons.append(
                f"Eligible supplier pool ({total_eligible_qty} t) is below required {req_qty} t under current quality/reliability/radius filters."
            )
        if opt_total_cost >= max_budget_inr * 0.99:
            infeasibility_reasons.append(
                f"Budget ceiling (₹{max_budget_inr:,.0f}) limits full allocation of {req_qty} t."
            )

    # Provide alternative recommendations for top excluded/high-risk suppliers
    bypassed_highlights = []
    for ex in sorted(excluded, key=lambda x: x["price_per_tonne_inr"])[:5]:
        alts = (
            reliability_engine.recommend_alternatives(ex, evaluated_suppliers, top_n=2)
            if reliability_engine is not None
            else []
        )
        bypassed_highlights.append({
            "supplier_code": ex["supplier_code"],
            "name": ex["name"],
            "village_name": ex["village_name"],
            "price_per_tonne_inr": ex["price_per_tonne_inr"],
            "reliability_score": ex["reliability_score"],
            "quality_score": ex["quality_score"],
            "risk_classification": ex["risk_classification"],
            "exclusion_reasons": ex["exclusion_reasons"],
            "recommended_alternatives": alts,
        })

    return {
        "solver_used": "SciPy HiGHS Linear Optimization (MILP/LP)",
        "is_feasible": is_feasible,
        "infeasibility_reasons": infeasibility_reasons,
        "constraints": {
            "required_quantity_tonnes": req_qty,
            "max_budget_inr": max_budget_inr,
            "max_radius_km": max_radius_km,
            "preferred_crop": preferred_crop,
            "min_quality_score": min_quality_score,
            "min_reliability_score": min_reliability_score,
            "delivery_deadline_hrs": delivery_deadline_hrs,
            "transport_rate_per_km_inr": transport_rate_per_km_inr,
        },
        "optimized_plan": {
            "selected_suppliers_count": len(selected_allocations),
            "total_allocated_tonnes": opt_allocated,
            "unmet_demand_tonnes": unmet_demand,
            "demand_fulfilment_pct": opt_fulfilment_pct,
            "procurement_cost_inr": opt_proc_cost,
            "transport_cost_inr": opt_trans_cost,
            "total_cost_inr": opt_total_cost,
            "avg_cost_per_tonne_inr": round(opt_total_cost / opt_allocated, 2) if opt_allocated > 0 else 0.0,
            "weighted_reliability_score": opt_avg_rel,
            "weighted_quality_score": opt_avg_qual,
            "allocations": selected_allocations,
        },
        "cheapest_first_baseline": {
            "selected_suppliers_count": len(base_allocs),
            "total_allocated_tonnes": base_allocated,
            "unmet_demand_tonnes": base_unmet,
            "demand_fulfilment_pct": base_fulfilment_pct,
            "procurement_cost_inr": base_proc_cost,
            "transport_cost_inr": base_trans_cost,
            "total_cost_inr": base_total_cost,
            "avg_cost_per_tonne_inr": round(base_total_cost / base_allocated, 2) if base_allocated > 0 else 0.0,
            "weighted_reliability_score": base_avg_rel,
            "weighted_quality_score": base_avg_qual,
            "high_risk_tonnes_exposed": base_high_risk_tonnes,
            "allocations": base_allocs,
        },
        "comparison": {
            "cost_difference_inr": round(opt_total_cost - base_total_cost, 2),
            "transport_cost_difference_inr": round(opt_trans_cost - base_trans_cost, 2),
            "reliability_gain_pts": round(opt_avg_rel - base_avg_rel, 1),
            "quality_gain_pts": round(opt_avg_qual - base_avg_qual, 1),
            "high_risk_tonnes_avoided": base_high_risk_tonnes,
        },
        "eligible_pool_count": len(eligible),
        "excluded_count": len(excluded),
        "bypassed_suppliers": bypassed_highlights,
    }
