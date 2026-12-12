"""Smart Route Optimization using Capacitated Nearest-Neighbour + 2-Opt Local Search."""

from typing import Any
from utils.geo import haversine_km


def _route_distance(points: list[tuple[float, float]]) -> float:
    total = 0.0
    for i in range(len(points) - 1):
        total += haversine_km(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1])
    return round(total, 2)


def _two_opt_stops(
    start_pt: tuple[float, float],
    stops: list[dict[str, Any]],
    end_pt: tuple[float, float],
) -> list[dict[str, Any]]:
    """Apply 2-opt edge-swap optimization to pickup sequence while keeping start & end fixed."""
    if len(stops) < 3:
        return stops
    best = list(stops)
    improved = True
    while improved:
        improved = False
        best_dist = _route_distance([start_pt] + [(s["lat"], s["lng"]) for s in best] + [end_pt])
        for i in range(len(best) - 1):
            for j in range(i + 1, len(best)):
                candidate = best[:i] + list(reversed(best[i : j + 1])) + best[j + 1 :]
                cand_dist = _route_distance([start_pt] + [(s["lat"], s["lng"]) for s in candidate] + [end_pt])
                if cand_dist + 0.05 < best_dist:
                    best = candidate
                    best_dist = cand_dist
                    improved = True
                    break
            if improved:
                break
    return best


def optimize_collection_routes(
    allocations: list[dict[str, Any]],
    vehicles: list[Any],
    centres: list[Any],
    plant: Any,
    route_via_aggregation_centre: bool = True,
    transport_cost_multiplier: float = 1.0,
) -> dict[str, Any]:
    """Build capacitated vehicle pickup routes for allocated biomass suppliers."""
    active_vehicles = [v for v in vehicles if v.is_active]
    centre_map = {c.centre_code: c for c in centres}
    plant_pt = (plant.lat, plant.lng)

    # Expand allocations into vehicle-sized pickup tasks (max chunk = max vehicle capacity)
    max_veh_cap = max((v.capacity_tonnes for v in active_vehicles), default=16.0)
    pending_stops: list[dict[str, Any]] = []

    for alloc in allocations:
        qty = float(alloc["allocated_tonnes"])
        if qty <= 0:
            continue
        chunk_idx = 1
        while qty > 0.05:
            take = round(min(qty, max_veh_cap), 2)
            pending_stops.append({
                "stop_id": f"{alloc['supplier_code']}-{chunk_idx}",
                "supplier_code": alloc["supplier_code"],
                "supplier_name": alloc["name"],
                "village_name": alloc["village_name"],
                "biomass_type": alloc["biomass_type"],
                "pickup_tonnes": take,
                "lat": float(alloc["lat"]),
                "lng": float(alloc["lng"]),
            })
            qty = round(qty - take, 2)
            chunk_idx += 1

    # Sort vehicles largest capacity first for high-utilization dispatching
    ordered_vehicles = sorted(active_vehicles, key=lambda v: v.capacity_tonnes, reverse=True)
    vehicle_routes: list[dict[str, Any]] = []
    unassigned_stops: list[dict[str, Any]] = []

    remaining = list(pending_stops)

    for veh in ordered_vehicles:
        if not remaining:
            break
        start_centre = centre_map.get(veh.base_centre_code) or centres[0]
        cur_lat, cur_lng = start_centre.lat, start_centre.lng
        cap_left = float(veh.capacity_tonnes)
        chosen: list[dict[str, Any]] = []

        while remaining and cap_left > 0.25:
            # Prefer a stop that fits wholly within remaining capacity; otherwise split nearest stop
            fitting = [s for s in remaining if s["pickup_tonnes"] <= cap_left + 0.01]
            if fitting:
                nearest = min(
                    fitting,
                    key=lambda s: haversine_km(cur_lat, cur_lng, s["lat"], s["lng"]),
                )
                chosen.append(nearest)
                remaining.remove(nearest)
                cap_left = round(cap_left - nearest["pickup_tonnes"], 2)
                cur_lat, cur_lng = nearest["lat"], nearest["lng"]
            else:
                nearest = min(
                    remaining,
                    key=lambda s: haversine_km(cur_lat, cur_lng, s["lat"], s["lng"]),
                )
                take = round(cap_left, 2)
                if take <= 0.25:
                    break
                split_stop = {**nearest, "pickup_tonnes": take}
                nearest["pickup_tonnes"] = round(nearest["pickup_tonnes"] - take, 2)
                chosen.append(split_stop)
                cap_left = 0.0
                cur_lat, cur_lng = split_stop["lat"], split_stop["lng"]

        if not chosen:
            continue

        # Determine drop hub: nearest aggregation centre to last pickup or base centre
        if route_via_aggregation_centre and centres:
            avg_lat = sum(s["lat"] for s in chosen) / len(chosen)
            avg_lng = sum(s["lng"] for s in chosen) / len(chosen)
            drop_centre = min(centres, key=lambda c: haversine_km(avg_lat, avg_lng, c.lat, c.lng))
            end_pt = (drop_centre.lat, drop_centre.lng)
            chosen = _two_opt_stops((start_centre.lat, start_centre.lng), chosen, end_pt)
            waypoints = (
                [{"label": f"{start_centre.name} (Start)", "type": "centre", "lat": start_centre.lat, "lng": start_centre.lng}]
                + [
                    {
                        "label": f"{s['supplier_name']} ({s['pickup_tonnes']}t)",
                        "type": "supplier",
                        "supplier_code": s["supplier_code"],
                        "village_name": s["village_name"],
                        "pickup_tonnes": s["pickup_tonnes"],
                        "lat": s["lat"],
                        "lng": s["lng"],
                    }
                    for s in chosen
                ]
                + [{"label": f"{drop_centre.name} (Hub)", "type": "centre", "lat": drop_centre.lat, "lng": drop_centre.lng}]
                + [{"label": f"{plant.name} (Plant)", "type": "plant", "lat": plant.lat, "lng": plant.lng}]
            )
        else:
            chosen = _two_opt_stops((start_centre.lat, start_centre.lng), chosen, plant_pt)
            waypoints = (
                [{"label": f"{start_centre.name} (Start)", "type": "centre", "lat": start_centre.lat, "lng": start_centre.lng}]
                + [
                    {
                        "label": f"{s['supplier_name']} ({s['pickup_tonnes']}t)",
                        "type": "supplier",
                        "supplier_code": s["supplier_code"],
                        "village_name": s["village_name"],
                        "pickup_tonnes": s["pickup_tonnes"],
                        "lat": s["lat"],
                        "lng": s["lng"],
                    }
                    for s in chosen
                ]
                + [{"label": f"{plant.name} (Plant)", "type": "plant", "lat": plant.lat, "lng": plant.lng}]
            )

        route_dist_km = _route_distance([(w["lat"], w["lng"]) for w in waypoints])
        load_tonnes = round(sum(s["pickup_tonnes"] for s in chosen), 2)
        util_pct = round((load_tonnes / veh.capacity_tonnes) * 100.0, 1)
        est_cost = round(
            (veh.fixed_trip_cost_inr + route_dist_km * veh.rate_per_km_inr) * transport_cost_multiplier,
            2,
        )

        vehicle_routes.append({
            "vehicle_code": veh.vehicle_code,
            "vehicle_type": veh.vehicle_type,
            "registration_no": veh.registration_no,
            "capacity_tonnes": veh.capacity_tonnes,
            "load_tonnes": load_tonnes,
            "utilization_pct": util_pct,
            "stops_count": len(chosen),
            "pickup_sequence": [
                {
                    "sequence_order": idx + 1,
                    "supplier_code": s["supplier_code"],
                    "supplier_name": s["supplier_name"],
                    "village_name": s["village_name"],
                    "biomass_type": s["biomass_type"],
                    "pickup_tonnes": s["pickup_tonnes"],
                    "lat": s["lat"],
                    "lng": s["lng"],
                }
                for idx, s in enumerate(chosen)
            ],
            "waypoints": waypoints,
            "total_distance_km": route_dist_km,
            "estimated_cost_inr": est_cost,
            "base_centre_code": start_centre.centre_code,
        })

    # If leftover stops couldn't fit in single pass (demand > fleet single-trip capacity), note multi-trip overflow
    unassigned_stops = remaining

    total_distance = round(sum(r["total_distance_km"] for r in vehicle_routes), 2)
    total_cost = round(sum(r["estimated_cost_inr"] for r in vehicle_routes), 2)
    total_load = round(sum(r["load_tonnes"] for r in vehicle_routes), 2)
    total_used_cap = round(sum(r["capacity_tonnes"] for r in vehicle_routes), 2)
    avg_utilization = round((total_load / total_used_cap) * 100.0, 1) if total_used_cap > 0 else 0.0

    # Calculate unoptimized direct-trip baseline (each supplier visited individually from plant) for dynamic comparison
    unoptimized_distance = round(
        sum(
            2.0 * haversine_km(s["lat"], s["lng"], plant.lat, plant.lng)
            for s in pending_stops
        ),
        2,
    )
    unoptimized_cost = round(
        sum(
            (580.0 + 2.0 * haversine_km(s["lat"], s["lng"], plant.lat, plant.lng) * 42.0) * transport_cost_multiplier
            for s in pending_stops
        ),
        2,
    )

    return {
        "algorithm": "Capacitated Nearest-Neighbour + 2-Opt Local Search",
        "traffic_disclaimer": (
            "Distances use Haversine coordinates with a 1.22x rural road factor. "
            "No live traffic API integration is claimed."
        ),
        "vehicles_dispatched": len(vehicle_routes),
        "total_fleet_size": len(active_vehicles),
        "total_pickup_tonnes": total_load,
        "total_route_distance_km": total_distance,
        "estimated_transport_cost_inr": total_cost,
        "avg_vehicle_utilization_pct": avg_utilization,
        "unassigned_stops_count": len(unassigned_stops),
        "unassigned_tonnes": round(sum(u["pickup_tonnes"] for u in unassigned_stops), 2),
        "baseline_unoptimized_distance_km": unoptimized_distance,
        "baseline_unoptimized_cost_inr": unoptimized_cost,
        "distance_saved_km": round(max(0.0, unoptimized_distance - total_distance), 2),
        "routes": vehicle_routes,
    }
