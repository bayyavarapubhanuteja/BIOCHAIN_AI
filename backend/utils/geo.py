"""Geographical distance utilities for BioChain AI."""

import math

ROAD_WINDING_FACTOR = 1.22


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float, road_factor: float = ROAD_WINDING_FACTOR) -> float:
    """Compute approximate road distance in km between two lat/lng points."""
    r = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)

    a = math.sin(d_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(r * c * road_factor, 2)
