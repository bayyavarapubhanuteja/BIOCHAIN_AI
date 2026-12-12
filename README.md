# BioChain AI – Intelligent Biomass Supply Chain Platform

Proposed for **HP PowerLab 3.0** by **HPCL Renewable and Green Energy Limited (HPRGE)**.

BioChain AI connects farmers, biomass aggregators, transporters, and Compressed Biogas (CBG) plant managers around the operational workflow:

**PREDICT → AGGREGATE → PROCURE → OPTIMIZE → TRACK**

---

## Demonstration Disclaimer

All geographical coordinates (centred around the Karnal–Panipat agricultural belt, Haryana), 20 villages, 50 supplier records, 3 aggregation centres, 10 vehicles, and ML predictions/digital-twin vehicle movements are **synthetic demonstration data**. They are designed to demonstrate algorithmic decision support and are not validated real-world operational telemetry.

---

## Core Modules & Three Flagship AI Features

1. **AI Crop Residue Prediction Engine (Flagship Feature 1)**
   - Scikit-learn `RandomForestRegressor` trained on synthetic agronomic data alongside a transparent baseline formula (`Area × Yield × RPR × Recoverable %`).
   - Supports acres/hectares conversion, village-wise potential across 20 villages, high/low-potential identification, crop-wise split, and monthly/weekly harvest forecasts.

2. **Intelligent Supplier Reliability & Risk Prediction (Flagship Feature 2)**
   - Scikit-learn `RandomForestClassifier` scoring all 50 synthetic suppliers into `Highly Reliable`, `Moderately Reliable`, and `High Risk` using delivery timeliness, quality consistency, rejection rate, moisture, and fulfilment ratio.
   - Directly gates the Smart Procurement Optimizer and recommends reliable replacement suppliers with explicit reasons.

3. **Biomass Digital Twin – What-If Simulator (Flagship Feature 3)**
   - Interactive Leaflet network visualizing 50 suppliers, 20 villages, 3 aggregation centres, 1 CBG plant, and 10 simulated transport vehicles.
   - Dynamically executes **4 interactive scenarios** using the live LP and CVRP engines:
     1. Biomass availability decreases by 20%
     2. Transportation cost increases by 15%
     3. Major supplier becomes unavailable
     4. Plant demand increases by 30%
   - Shows Before-vs-After cost, supply, shortage, fulfilment, route distance, vehicle utilization, and newly activated replacement suppliers.

4. **Operational Supply Chain Modules**
   - **Overview Dashboard**: 7 KPIs, 5 Recharts visualizations, and Action Centre.
   - **Biomass Availability Map**: OpenStreetMap + Leaflet with crop, quantity, distance, and availability filters + shortage zones.
   - **Smart Procurement Optimizer**: SciPy HiGHS Linear Optimization minimizing procurement + transport cost with Cheapest-First Baseline comparison.
   - **Aggregation Centre Recommendation**: Biomass-weighted K-Means clustering (`k = 2..5`) vs the 3 existing physical facilities.
   - **Smart Route Optimization**: Capacitated Nearest-Neighbour + 2-Opt CVRP solver across the 10-vehicle fleet.
   - **Quality & Inventory Management**: Persistent SQLite/PostgreSQL batch tracking, moisture/contamination inspection, stock ageing, low-stock alerts, and QR code batch traceability.
   - **Supply Shortage Alerts**: Multi-period gap detection and backup supplier/hub/transport mitigation plans.
   - **Performance Analytics**: Dynamically calculated Baseline vs Optimized metric comparisons with CSV export.

---

## Local Setup & Execution

### 1. Backend (FastAPI + SQLite/PostgreSQL)

```bash
cd backend
python3 -m venv --system-site-packages .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + TypeScript + Tailwind + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Docker Compose (PostgreSQL + Backend + Nginx Frontend)

```bash
docker compose up --build
```

- Frontend: `http://localhost:8080`
- Backend API: `http://localhost:8000/docs`
- PostgreSQL: `localhost:5432`

---

## Running Backend Tests

```bash
cd backend
.venv/bin/python -m pytest -v tests/test_api.py
```
