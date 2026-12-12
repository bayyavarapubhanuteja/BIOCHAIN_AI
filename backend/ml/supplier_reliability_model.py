"""Feature 2: Intelligent Supplier Reliability & Risk Prediction using RandomForestClassifier."""

from typing import Any
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

RISK_CLASSES = ["High Risk", "Moderately Reliable", "Highly Reliable"]


class SupplierReliabilityEngine:
    """Evaluates supplier delivery reliability and classifies operational risk."""

    def __init__(self) -> None:
        self.classifier: RandomForestClassifier | None = None
        self.accuracy: float = 0.0
        self.training_samples: int = 900
        self._train_synthetic_classifier()

    def _train_synthetic_classifier(self) -> None:
        rng = np.random.default_rng(108)
        n = self.training_samples

        # Generate balanced synthetic supplier histories across 3 risk archetypes
        tier = rng.choice([0, 1, 2], size=n, p=[0.25, 0.35, 0.40])  # 0=High Risk, 1=Moderate, 2=Highly Reliable

        on_time_ratio = np.where(
            tier == 2,
            rng.uniform(0.84, 0.99, n),
            np.where(tier == 1, rng.uniform(0.64, 0.83, n), rng.uniform(0.30, 0.62, n)),
        )
        delay_freq = np.where(
            tier == 2,
            rng.uniform(0.01, 0.14, n),
            np.where(tier == 1, rng.uniform(0.14, 0.30, n), rng.uniform(0.28, 0.58, n)),
        )
        rejected_pct = np.where(
            tier == 2,
            rng.uniform(0.0, 0.03, n),
            np.where(tier == 1, rng.uniform(0.02, 0.08, n), rng.uniform(0.07, 0.24, n)),
        )
        quality_score = np.where(
            tier == 2,
            rng.uniform(82.0, 97.0, n),
            np.where(tier == 1, rng.uniform(68.0, 83.0, n), rng.uniform(45.0, 69.0, n)),
        )
        supply_consistency = np.where(
            tier == 2,
            rng.uniform(0.85, 0.98, n),
            np.where(tier == 1, rng.uniform(0.66, 0.84, n), rng.uniform(0.38, 0.65, n)),
        )
        fulfilment_ratio = np.where(
            tier == 2,
            rng.uniform(0.88, 0.99, n),
            np.where(tier == 1, rng.uniform(0.72, 0.90, n), rng.uniform(0.45, 0.74, n)),
        )
        avg_delay_hrs = np.where(
            tier == 2,
            rng.uniform(0.3, 2.5, n),
            np.where(tier == 1, rng.uniform(2.4, 6.0, n), rng.uniform(5.8, 15.0, n)),
        )
        moisture_pct = np.where(
            tier == 2,
            rng.uniform(10.5, 15.8, n),
            np.where(tier == 1, rng.uniform(15.0, 19.2, n), rng.uniform(18.8, 26.0, n)),
        )

        quality_consistency = supply_consistency * (quality_score / 100.0)
        X = np.column_stack([
            on_time_ratio,
            quality_consistency,
            delay_freq,
            rejected_pct,
            fulfilment_ratio,
            avg_delay_hrs,
            moisture_pct,
        ])
        y = tier

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
        clf = RandomForestClassifier(n_estimators=120, max_depth=10, random_state=42, n_jobs=1)
        clf.fit(X_train, y_train)
        preds = clf.predict(X_test)
        self.classifier = clf
        self.accuracy = round(float(accuracy_score(y_test, preds)), 4)

    @staticmethod
    def extract_features(supplier: Any) -> dict[str, float]:
        hist = max(1, int(supplier.historical_deliveries))
        on_time_ratio = float(supplier.on_time_deliveries) / hist
        delay_freq = float(supplier.delayed_deliveries) / hist
        rejected_pct = float(supplier.rejected_deliveries) / hist
        avail = max(0.1, float(supplier.available_quantity_tonnes))
        fulfilment_ratio = min(1.0, float(supplier.verified_quantity_tonnes) / avail)
        quality_consistency = float(supplier.supply_consistency) * (float(supplier.quality_score) / 100.0)

        return {
            "on_time_ratio": round(on_time_ratio, 4),
            "quality_consistency": round(quality_consistency, 4),
            "delay_frequency": round(delay_freq, 4),
            "rejected_pct": round(rejected_pct, 4),
            "fulfilment_ratio": round(fulfilment_ratio, 4),
            "avg_delay_hrs": float(supplier.avg_delivery_delay_hrs),
            "moisture_pct": float(supplier.avg_moisture_pct),
        }

    @staticmethod
    def compute_transparent_reliability_score(features: dict[str, float], quality_score: float) -> float:
        """Transparent weighted indicator (0-100) derived from historical metrics (not a real-world probability)."""
        on_time_pts = features["on_time_ratio"] * 40.0
        consistency_pts = features["quality_consistency"] * 25.0
        rejection_pts = max(0.0, 1.0 - features["rejected_pct"] * 4.0) * 15.0
        delay_pts = max(0.0, 1.0 - features["avg_delay_hrs"] / 15.0) * 10.0
        fulfilment_pts = features["fulfilment_ratio"] * 10.0
        # Mild bonus/penalty for raw quality score alignment
        raw_score = on_time_pts + consistency_pts + rejection_pts + delay_pts + fulfilment_pts
        blended = 0.85 * raw_score + 0.15 * float(quality_score)
        return round(max(0.0, min(100.0, blended)), 1)

    def evaluate_supplier(self, supplier: Any) -> dict[str, Any]:
        feats = self.extract_features(supplier)
        score = self.compute_transparent_reliability_score(feats, supplier.quality_score)

        if self.classifier is not None:
            vec = np.array([[
                feats["on_time_ratio"],
                feats["quality_consistency"],
                feats["delay_frequency"],
                feats["rejected_pct"],
                feats["fulfilment_ratio"],
                feats["avg_delay_hrs"],
                feats["moisture_pct"],
            ]])
            pred_idx = int(self.classifier.predict(vec)[0])
            risk_class = RISK_CLASSES[pred_idx]
        else:
            if score >= 80:
                risk_class = "Highly Reliable"
            elif score >= 62:
                risk_class = "Moderately Reliable"
            else:
                risk_class = "High Risk"

        # Determine clear risk reasons
        risk_flags = []
        if feats["on_time_ratio"] < 0.70:
            risk_flags.append(f"Low on-time delivery rate ({round(feats['on_time_ratio'] * 100)}%)")
        if feats["rejected_pct"] > 0.06:
            risk_flags.append(f"High batch rejection rate ({round(feats['rejected_pct'] * 100, 1)}%)")
        if float(supplier.avg_moisture_pct) > 18.0:
            risk_flags.append(f"Elevated moisture ({supplier.avg_moisture_pct}%)")
        if float(supplier.avg_delivery_delay_hrs) > 5.0:
            risk_flags.append(f"Avg delivery delay {supplier.avg_delivery_delay_hrs} hrs")
        if not supplier.is_available:
            risk_flags.append("Currently marked unavailable")

        if not risk_flags:
            risk_flags.append("Consistent on-time & low-moisture deliveries")

        return {
            "id": supplier.id,
            "supplier_code": supplier.supplier_code,
            "name": supplier.name,
            "village_id": supplier.village_id,
            "village_name": supplier.village_name,
            "biomass_type": supplier.biomass_type,
            "available_quantity_tonnes": supplier.available_quantity_tonnes,
            "verified_quantity_tonnes": supplier.verified_quantity_tonnes,
            "price_per_tonne_inr": supplier.price_per_tonne_inr,
            "avg_moisture_pct": supplier.avg_moisture_pct,
            "quality_score": supplier.quality_score,
            "historical_deliveries": supplier.historical_deliveries,
            "on_time_deliveries": supplier.on_time_deliveries,
            "delayed_deliveries": supplier.delayed_deliveries,
            "rejected_deliveries": supplier.rejected_deliveries,
            "supply_consistency": supplier.supply_consistency,
            "avg_delivery_delay_hrs": supplier.avg_delivery_delay_hrs,
            "lat": supplier.lat,
            "lng": supplier.lng,
            "distance_to_plant_km": supplier.distance_to_plant_km,
            "is_available": supplier.is_available,
            "is_verified": supplier.is_verified,
            "reliability_score": score,
            "risk_classification": risk_class,
            "features": feats,
            "risk_reasons": risk_flags,
        }

    def evaluate_all(self, suppliers: list[Any]) -> list[dict[str, Any]]:
        evaluated = [self.evaluate_supplier(s) for s in suppliers]
        evaluated.sort(key=lambda x: x["reliability_score"], reverse=True)
        return evaluated

    def recommend_alternatives(
        self,
        target: dict[str, Any],
        evaluated_suppliers: list[dict[str, Any]],
        top_n: int = 3,
    ) -> list[dict[str, Any]]:
        """Suggest reliable alternative suppliers matching crop type & proximity."""
        candidates = []
        for s in evaluated_suppliers:
            if s["supplier_code"] == target["supplier_code"] or not s["is_available"]:
                continue
            if s["risk_classification"] == "High Risk":
                continue
            same_crop_bonus = 15.0 if s["biomass_type"] == target["biomass_type"] else 0.0
            rank_metric = s["reliability_score"] + 0.35 * s["quality_score"] + same_crop_bonus - 0.5 * s["distance_to_plant_km"]
            reasons = [
                f"Reliability {s['reliability_score']}/100 ({s['risk_classification']})",
                f"Quality {s['quality_score']}/100, Moisture {s['avg_moisture_pct']}%",
                f"{s['distance_to_plant_km']} km from CBG plant",
            ]
            if s["biomass_type"] == target["biomass_type"]:
                reasons.insert(0, f"Matches {target['biomass_type']} requirement")
            candidates.append({
                "supplier_code": s["supplier_code"],
                "name": s["name"],
                "village_name": s["village_name"],
                "biomass_type": s["biomass_type"],
                "available_quantity_tonnes": s["available_quantity_tonnes"],
                "price_per_tonne_inr": s["price_per_tonne_inr"],
                "reliability_score": s["reliability_score"],
                "quality_score": s["quality_score"],
                "risk_classification": s["risk_classification"],
                "distance_to_plant_km": s["distance_to_plant_km"],
                "recommendation_reason": "; ".join(reasons),
                "_rank": rank_metric,
            })

        candidates.sort(key=lambda x: x["_rank"], reverse=True)
        for c in candidates:
            c.pop("_rank", None)
        return candidates[:top_n]


supplier_reliability_engine = SupplierReliabilityEngine()
