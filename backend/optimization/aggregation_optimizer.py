"""Aggregation Centre Recommendation using K-Means Clustering & Capacity-Aware Allocation."""

from typing import Any
import numpy as np
from sklearn.cluster import KMeans

from utils.geo import haversine_km


def evaluate_existing_centres(
    suppliers: list[Any],
    centres: list[Any],
    plant: Any,
    transport_rate_per_km: float = 42.0,
) -> list[dict[str, Any]]:
    """Assign available suppliers to nearest existing physical aggregation centre."""
    assignments: dict[str, list[dict[str, Any]]] = {c.centre_code: [] for c in centres}

    for s in suppliers:
        if not s.is_available:
            continue
        best_c = min(centres, key=lambda c: haversine_km(s.lat, s.lng, c.lat, c.lng))
        dist_to_c = haversine_km(s.lat, s.lng, best_c.lat, best_c.lng)
        assignments[best_c.centre_code].append({
            "supplier_code": s.supplier_code,
            "name": s.name,
            "village_name": s.village_name,
            "biomass_type": s.biomass_type,
            "available_quantity_tonnes": s.available_quantity_tonnes,
            "distance_to_centre_km": dist_to_c,
            "lat": s.lat,
            "lng": s.lng,
        })

    results = []
    for c in centres:
        assigned = assignments[c.centre_code]
        total_qty = round(sum(a["available_quantity_tonnes"] for a in assigned), 1)
        avg_dist = (
            round(sum(a["distance_to_centre_km"] for a in assigned) / len(assigned), 2)
            if assigned
            else 0.0
        )
        # Estimate collection cost (supplier->centre + operating cost + bulk transfer centre->plant)
        collection_transport = sum(
            (2.0 * a["distance_to_centre_km"] * transport_rate_per_km / 14.0) * a["available_quantity_tonnes"]
            for a in assigned
        )
        bulk_haul = (2.0 * c.distance_to_plant_km * transport_rate_per_km / 18.0) * total_qty
        operating_cost = total_qty * c.operating_cost_per_tonne_inr
        est_cost = round(collection_transport + bulk_haul + operating_cost, 2)

        utilization_pct = round((total_qty / c.storage_capacity_tonnes) * 100.0, 1) if c.storage_capacity_tonnes > 0 else 0.0

        results.append({
            "centre_code": c.centre_code,
            "name": c.name,
            "facility_type": "Existing Physical Facility",
            "lat": c.lat,
            "lng": c.lng,
            "storage_capacity_tonnes": c.storage_capacity_tonnes,
            "current_stock_tonnes": c.current_stock_tonnes,
            "assigned_suppliers_count": len(assigned),
            "estimated_collection_tonnes": total_qty,
            "storage_utilization_pct": utilization_pct,
            "avg_supplier_distance_km": avg_dist,
            "distance_to_plant_km": c.distance_to_plant_km,
            "estimated_collection_cost_inr": est_cost,
            "assigned_suppliers": assigned,
        })

    return results


def recommend_kmeans_centres(
    suppliers: list[Any],
    plant: Any,
    num_centres: int = 3,
    transport_rate_per_km: float = 42.0,
) -> dict[str, Any]:
    """Recommend optimal hub locations via biomass-weighted K-Means clustering."""
    active = [s for s in suppliers if s.is_available and s.available_quantity_tonnes > 0]
    k = max(2, min(6, int(num_centres), len(active)))

    coords = np.array([[s.lat, s.lng] for s in active])
    weights = np.array([s.available_quantity_tonnes for s in active])

    kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = kmeans.fit_predict(coords, sample_weight=weights)
    centroids = kmeans.cluster_centers_

    clusters: dict[int, list[dict[str, Any]]] = {i: [] for i in range(k)}
    for idx, s in enumerate(active):
        c_idx = int(labels[idx])
        c_lat, c_lng = float(centroids[c_idx][0]), float(centroids[c_idx][1])
        dist = haversine_km(s.lat, s.lng, c_lat, c_lng)
        clusters[c_idx].append({
            "supplier_code": s.supplier_code,
            "name": s.name,
            "village_name": s.village_name,
            "biomass_type": s.biomass_type,
            "available_quantity_tonnes": s.available_quantity_tonnes,
            "distance_to_centre_km": dist,
            "lat": s.lat,
            "lng": s.lng,
        })

    recommended = []
    for c_idx in range(k):
        c_lat = round(float(centroids[c_idx][0]), 5)
        c_lng = round(float(centroids[c_idx][1]), 5)
        assigned = clusters[c_idx]
        total_qty = round(sum(a["available_quantity_tonnes"] for a in assigned), 1)
        avg_dist = (
            round(sum(a["distance_to_centre_km"] for a in assigned) / len(assigned), 2)
            if assigned
            else 0.0
        )
        dist_to_plant = haversine_km(c_lat, c_lng, plant.lat, plant.lng)
        # Suggested capacity sized at 1.15x assigned volume (minimum 250t)
        rec_capacity = round(max(250.0, total_qty * 1.15), 0)
        utilization_pct = round((total_qty / rec_capacity) * 100.0, 1)

        collection_transport = sum(
            (2.0 * a["distance_to_centre_km"] * transport_rate_per_km / 14.0) * a["available_quantity_tonnes"]
            for a in assigned
        )
        bulk_haul = (2.0 * dist_to_plant * transport_rate_per_km / 18.0) * total_qty
        operating_cost = total_qty * 145.0
        est_cost = round(collection_transport + bulk_haul + operating_cost, 2)

        # Pick nearest village name for readable hub label
        top_village = assigned[0]["village_name"] if assigned else f"Zone {c_idx + 1}"
        recommended.append({
            "centre_code": f"REC-HUB-{c_idx + 1:02d}",
            "name": f"Recommended Hub {c_idx + 1} ({top_village} Cluster)",
            "facility_type": "Recommended K-Means Hub (Simulated)",
            "lat": c_lat,
            "lng": c_lng,
            "storage_capacity_tonnes": rec_capacity,
            "assigned_suppliers_count": len(assigned),
            "estimated_collection_tonnes": total_qty,
            "storage_utilization_pct": utilization_pct,
            "avg_supplier_distance_km": avg_dist,
            "distance_to_plant_km": dist_to_plant,
            "estimated_collection_cost_inr": est_cost,
            "assigned_suppliers": assigned,
        })

    return {
        "num_centres": k,
        "recommended_centres": recommended,
        "summary": {
            "total_collection_tonnes": round(sum(r["estimated_collection_tonnes"] for r in recommended), 1),
            "weighted_avg_supplier_distance_km": round(
                sum(r["avg_supplier_distance_km"] * r["assigned_suppliers_count"] for r in recommended)
                / max(1, len(active)),
                2,
            ),
            "avg_distance_to_plant_km": round(
                sum(r["distance_to_plant_km"] for r in recommended) / len(recommended), 2
            ),
            "total_estimated_cost_inr": round(sum(r["estimated_collection_cost_inr"] for r in recommended), 2),
        },
    }


def run_aggregation_analysis(
    suppliers: list[Any],
    centres: list[Any],
    plant: Any,
    num_centres: int = 3,
    transport_rate_per_km: float = 42.0,
) -> dict[str, Any]:
    """Compare existing physical centres vs K-Means recommendations across k=2..5."""
    existing = evaluate_existing_centres(suppliers, centres, plant, transport_rate_per_km)
    selected_rec = recommend_kmeans_centres(suppliers, plant, num_centres, transport_rate_per_km)

    k_comparison = []
    for k_val in [2, 3, 4, 5]:
        res_k = recommend_kmeans_centres(suppliers, plant, k_val, transport_rate_per_km)
        k_comparison.append({
            "num_centres": k_val,
            "avg_supplier_distance_km": res_k["summary"]["weighted_avg_supplier_distance_km"],
            "avg_distance_to_plant_km": res_k["summary"]["avg_distance_to_plant_km"],
            "total_estimated_cost_inr": res_k["summary"]["total_estimated_cost_inr"],
        })

    existing_total_cost = round(sum(e["estimated_collection_cost_inr"] for e in existing), 2)
    existing_avg_sup_dist = round(
        sum(e["avg_supplier_distance_km"] * e["assigned_suppliers_count"] for e in existing)
        / max(1, sum(e["assigned_suppliers_count"] for e in existing)),
        2,
    )

    return {
        "methodology": "Biomass-weighted K-Means clustering (Scikit-learn) vs existing 3 physical facilities",
        "existing_centres": existing,
        "existing_summary": {
            "num_centres": len(existing),
            "total_collection_tonnes": round(sum(e["estimated_collection_tonnes"] for e in existing), 1),
            "weighted_avg_supplier_distance_km": existing_avg_sup_dist,
            "total_estimated_cost_inr": existing_total_cost,
        },
        "recommended_configuration": selected_rec,
        "k_comparison": k_comparison,
    }
