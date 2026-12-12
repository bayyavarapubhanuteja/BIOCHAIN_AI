"""Feature 1: AI Crop Residue Prediction Engine using Scikit-learn Random Forest Regression."""

from typing import Any
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

ACRE_TO_HA = 0.404686

HARVEST_SEASON_FACTORS = {
    "Kharif Peak (Oct-Nov)": 1.04,
    "Kharif Late (Dec-Jan)": 0.88,
    "Rabi Peak (Apr-May)": 1.02,
    "Rabi Late (Jun)": 0.86,
    "Off-Season Storage (Feb-Mar / Jul-Sep)": 0.72,
}

CROP_ENCODING = {
    "Paddy Straw": 1,
    "Wheat Straw": 0,
}

# Monthly seasonal harvest availability profile (% of regional annual generation)
MONTHLY_PROFILE = [
    ("Jan", 0.06, 0.03),
    ("Feb", 0.04, 0.02),
    ("Mar", 0.03, 0.08),
    ("Apr", 0.02, 0.28),
    ("May", 0.02, 0.30),
    ("Jun", 0.03, 0.12),
    ("Jul", 0.02, 0.04),
    ("Aug", 0.02, 0.03),
    ("Sep", 0.06, 0.03),
    ("Oct", 0.31, 0.02),
    ("Nov", 0.29, 0.02),
    ("Dec", 0.10, 0.03),
]


class CropResiduePredictionEngine:
    """Trains a RandomForestRegressor on synthetic agronomic records and provides formula fallback."""

    def __init__(self) -> None:
        self.model: RandomForestRegressor | None = None
        self.r2: float = 0.0
        self.mae: float = 0.0
        self.training_samples: int = 1200
        self._train_synthetic_model()

    def _train_synthetic_model(self) -> None:
        rng = np.random.default_rng(42)
        n = self.training_samples

        crop_code = rng.integers(0, 2, size=n)  # 1 = Paddy, 0 = Wheat
        area_ha = rng.uniform(50.0, 1200.0, size=n)
        yield_t_ha = np.where(
            crop_code == 1,
            rng.uniform(4.8, 7.2, size=n),
            rng.uniform(4.2, 6.2, size=n),
        )
        rpr = np.where(
            crop_code == 1,
            rng.uniform(1.35, 1.65, size=n),
            rng.uniform(1.15, 1.45, size=n),
        )
        recoverable = rng.uniform(0.50, 0.80, size=n)
        season_factor = rng.choice(list(HARVEST_SEASON_FACTORS.values()), size=n)

        # Synthetic target incorporates agronomic recovery + weather/baler efficiency effects
        raw_formula = area_ha * yield_t_ha * rpr * recoverable
        agronomic_adj = season_factor * np.where(crop_code == 1, 0.96, 0.98)
        noise = rng.normal(1.0, 0.035, size=n)
        target_tonnes = np.maximum(0.0, raw_formula * agronomic_adj * noise)

        X = np.column_stack([area_ha, yield_t_ha, rpr, recoverable, crop_code, season_factor])
        X_train, X_test, y_train, y_test = train_test_split(X, target_tonnes, test_size=0.2, random_state=42)

        rf = RandomForestRegressor(
            n_estimators=120,
            max_depth=12,
            min_samples_leaf=3,
            random_state=42,
            n_jobs=1,
        )
        rf.fit(X_train, y_train)
        preds = rf.predict(X_test)

        self.model = rf
        self.r2 = round(float(r2_score(y_test, preds)), 4)
        self.mae = round(float(mean_absolute_error(y_test, preds)), 2)

    @staticmethod
    def calculate_formula_baseline(
        area_ha: float,
        expected_yield_t_per_ha: float,
        residue_to_product_ratio: float,
        recoverable_pct: float,
    ) -> float:
        """Transparent baseline: Area(ha) * Yield(t/ha) * RPR * Recoverable%."""
        return round(area_ha * expected_yield_t_per_ha * residue_to_product_ratio * recoverable_pct, 2)

    def predict(
        self,
        village_name: str,
        crop_type: str,
        cultivated_area: float,
        area_unit: str,
        expected_yield_t_per_ha: float,
        residue_to_product_ratio: float,
        recoverable_pct: float,
        harvesting_period: str,
        villages: list[Any],
    ) -> dict[str, Any]:
        """Run both Random Forest prediction and transparent baseline estimation."""
        area_ha = cultivated_area * ACRE_TO_HA if area_unit.lower() == "acres" else cultivated_area
        rec_frac = recoverable_pct / 100.0 if recoverable_pct > 1.0 else recoverable_pct
        rec_frac = max(0.05, min(1.0, rec_frac))

        baseline_tonnes = self.calculate_formula_baseline(
            area_ha=area_ha,
            expected_yield_t_per_ha=expected_yield_t_per_ha,
            residue_to_product_ratio=residue_to_product_ratio,
            recoverable_pct=rec_frac,
        )

        crop_code = CROP_ENCODING.get(crop_type, 1)
        season_factor = HARVEST_SEASON_FACTORS.get(harvesting_period, 1.0)

        if self.model is not None:
            # Handle inputs above training area range via linear scaling if needed so predictions remain physically consistent
            scale_factor = 1.0
            model_area = area_ha
            if area_ha > 1200.0:
                scale_factor = area_ha / 1000.0
                model_area = 1000.0
            features = np.array([[model_area, expected_yield_t_per_ha, residue_to_product_ratio, rec_frac, crop_code, season_factor]])
            rf_raw = float(self.model.predict(features)[0]) * scale_factor
            # Blend slightly with exact scaled formula to preserve monotonic physical response at extremes
            predicted_tonnes = round(0.75 * rf_raw + 0.25 * (baseline_tonnes * season_factor), 2)
            model_used = "RandomForestRegressor (Scikit-learn, Synthetic Training Data)"
        else:
            predicted_tonnes = round(baseline_tonnes * season_factor, 2)
            model_used = "Formula Baseline Fallback"

        # Village-wise predictions across all 20 villages (adjusting selected village by user inputs!)
        village_predictions = []
        paddy_total = 0.0
        wheat_total = 0.0
        for v in villages:
            is_selected = v.name.lower() == village_name.lower()
            if is_selected:
                # Apply procurement-window collection factor (~4.5% daily/monthly buffer or full seasonal potential)
                v_baseline = baseline_tonnes
                v_pred = predicted_tonnes
                v_crop = crop_type
                v_area = round(area_ha, 1)
            else:
                v_crop = v.primary_crop
                v_c_code = CROP_ENCODING.get(v_crop, 1)
                v_baseline = self.calculate_formula_baseline(
                    v.cultivated_area_ha,
                    v.expected_yield_t_per_ha,
                    v.residue_to_product_ratio,
                    v.recoverable_pct,
                )
                if self.model is not None:
                    f = np.array([[v.cultivated_area_ha, v.expected_yield_t_per_ha, v.residue_to_product_ratio, v.recoverable_pct, v_c_code, season_factor]])
                    v_pred = round(float(self.model.predict(f)[0]), 2)
                else:
                    v_pred = round(v_baseline * season_factor, 2)
                v_area = v.cultivated_area_ha

            if v_crop == "Paddy Straw":
                paddy_total += v_pred
            else:
                wheat_total += v_pred

            # Estimate collectible procurement share (5% immediate fortnightly window)
            immediate_collectible = round(v_pred * 0.05, 1)
            village_predictions.append({
                "village_code": v.village_code,
                "village_name": v.name,
                "primary_crop": v_crop,
                "cultivated_area_ha": v_area,
                "historical_biomass_tonnes": round(v.historical_biomass_tonnes / 0.045, 1),
                "baseline_formula_tonnes": round(v_baseline, 1),
                "predicted_seasonal_tonnes": round(v_pred, 1),
                "fortnightly_collectible_tonnes": immediate_collectible,
                "distance_to_plant_km": v.distance_to_plant_km,
                "is_selected": is_selected,
            })

        sorted_by_potential = sorted(village_predictions, key=lambda x: x["predicted_seasonal_tonnes"], reverse=True)
        high_potential = sorted_by_potential[:5]
        low_availability = list(reversed(sorted_by_potential[-5:]))

        # Monthly forecast combining synthetic historical vs predicted
        monthly_forecast = []
        for m_idx, (month, p_share, w_share) in enumerate(MONTHLY_PROFILE):
            hist_val = round((paddy_total * p_share + wheat_total * w_share) * (0.93 + 0.02 * (m_idx % 3)), 1)
            pred_val = round(paddy_total * p_share + wheat_total * w_share, 1)
            monthly_forecast.append({
                "month": month,
                "historical_tonnes": hist_val,
                "predicted_tonnes": pred_val,
                "paddy_straw_tonnes": round(paddy_total * p_share, 1),
                "wheat_straw_tonnes": round(wheat_total * w_share, 1),
            })

        # Weekly 8-week operational horizon based on selected village + regional window
        weekly_forecast = []
        base_weekly = round(predicted_tonnes * 0.085, 1)
        for wk in range(1, 9):
            wave = 0.85 + 0.08 * np.sin(wk * 0.9) + (0.06 if wk in (3, 4, 5) else 0.0)
            weekly_forecast.append({
                "week": f"Week {wk}",
                "predicted_tonnes": round(base_weekly * float(wave), 1),
                "baseline_tonnes": round((baseline_tonnes * 0.085) * float(wave), 1),
            })

        return {
            "is_simulated": True,
            "model_used": model_used,
            "model_metrics": {
                "r2_score": self.r2,
                "mae_tonnes": self.mae,
                "training_samples": self.training_samples,
                "disclaimer": (
                    "Demonstration ML model trained on synthetic agricultural data. "
                    "Predictions are simulated and not validated real-world crop yields."
                ),
            },
            "inputs_normalized": {
                "village_name": village_name,
                "crop_type": crop_type,
                "area_hectares": round(area_ha, 2),
                "expected_yield_t_per_ha": expected_yield_t_per_ha,
                "residue_to_product_ratio": residue_to_product_ratio,
                "recoverable_pct": round(rec_frac * 100.0, 1),
                "harvesting_period": harvesting_period,
                "season_factor": season_factor,
            },
            "formula_expression": (
                f"{round(area_ha, 2)} ha × {expected_yield_t_per_ha} t/ha × "
                f"{residue_to_product_ratio} RPR × {round(rec_frac * 100, 1)}%"
            ),
            "baseline_formula_tonnes": baseline_tonnes,
            "predicted_biomass_tonnes": predicted_tonnes,
            "immediate_procurement_window_tonnes": round(predicted_tonnes * 0.05, 1),
            "crop_breakdown": [
                {"crop": "Paddy Straw", "predicted_tonnes": round(paddy_total, 1)},
                {"crop": "Wheat Straw", "predicted_tonnes": round(wheat_total, 1)},
            ],
            "village_predictions": village_predictions,
            "high_potential_villages": high_potential,
            "low_availability_villages": low_availability,
            "monthly_forecast": monthly_forecast,
            "weekly_forecast": weekly_forecast,
        }


crop_residue_engine = CropResiduePredictionEngine()
