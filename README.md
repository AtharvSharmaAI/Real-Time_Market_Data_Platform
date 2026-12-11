# Real-Time Market Data Platform

A local, reproducible streaming platform for ingesting, validating, and analyzing simulated trade data in real time. It computes 5-second windowed VWAP and volatility metrics, detects price/volume anomalies, and evaluates system resilience under injected faults. Metrics are collected with **Prometheus** and surfaced alongside live controls in a **React + FastAPI** dashboard.

## Architecture

```mermaid
flowchart LR
    G["Generator / Replay / Fault Injection"] --> K["Kafka"]
    K --> P["Stream Processor<br/>(Validation, DLQ, Dedup, Watermark, 5s Windows, VWAP, Volatility, Anomaly Detection)"]
    P --> PE["processed-events"]
    PE --> KC["Kafka Connect"]
    KC --> CH["ClickHouse"]
    CH --> API["FastAPI Backend"]
    API --> UI["React UI (Dashboard, Anomalies, Simulation)"]
    P --> PROM["Prometheus (Metrics & PromQL)"]
    API --> PROM
```

## Results

Chaos and resilience experiments executed via `python -m chaos.runner`:

| Experiment | Fault Injected | Key Outcome | Recovery Time |
| --- | --- | --- | --- |
| `processor_kill` | Stopped `processor` service | Accrued 1,500 events lag; **0 events lost** (at-least-once verified) | 30.0s |
| `traffic_burst` | 5x traffic burst (500 events/sec for 10s) | Peak consumer lag: 3,500 events; returned to 100 events/sec baseline | 70.0s |
| `bad_data` | 150 malformed + 75 duplicate events | 150 routed to DLQ, 75 duplicates dropped, 1,275 normal events processed | — |
| `late_events` | 300 events with 8–10s lateness | All 300 late events dropped (exceeded 3s watermark); 1,700 normal events accepted | — |

## Getting Started

### 1. Prerequisites & Installation
Ensure you have Python 3.10+, Node.js, and npm installed.
```bash
# Set up Python virtual environment and dependencies
uv sync

# Set up Node.js frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Running the Platform
Start the backend services (processor and FastAPI) and the React UI:
```bash
# Start FastAPI backend (includes /simulation/* controls)
python -m api.app.main

# Start React frontend
cd frontend
npm run dev
```
Open `http://localhost:3000` in your browser. Use the **Simulation** tab to start/stop the market data generator and run chaos experiments.

### 3. Prometheus Metrics
Start Prometheus via Docker Compose:
```bash
docker compose up -d prometheus
```
Open `http://localhost:9090` and use the **Graph** tab to query metrics with PromQL (e.g. `rate(events_processed_total[1m])`).

### 4. Running Tests & Experiments
```bash
# Run full pytest suite
./scripts/run_tests.sh

# Run chaos experiments
python -m chaos.runner
```

<details>
<summary>Weekly Tracker & Team Ownership</summary>

- **Person 1:** Ingestion + Kafka
- **Person 2:** Stream Processing + Anomaly Detection
- **Person 3:** ClickHouse + Kafka Connect + FastAPI + Frontend
- **Person 4:** Observability + Chaos + Evaluation

| Task | Owner | Status | Deadline/week |
| --- | --- | --- | --- |
| Kafka, Processor skeleton, ClickHouse, Prometheus setup | ALL | ✅ COMPLETED | WEEK 1 |
| Generator/replay, Kafka consumer, pipeline, basic metrics | ALL | ✅ COMPLETED | WEEK 2 |
| Malformed-data generation, validation + DLQ, DLQ storage | ALL | ✅ COMPLETED | WEEK 3 |
| Duplicate generation, deduplication + VWAP, storage | ALL | ✅ COMPLETED | WEEK 4 |
| Out-of-order generator, event-time + windows, latency metrics | ALL | ✅ COMPLETED | WEEK 5 |
| Late events, watermark + lateness, late-event storage | ALL | ✅ COMPLETED | WEEK 6 |
| Stable replay, volatility, Kafka Connect + FastAPI, monitoring | ALL | ✅ COMPLETED | WEEK 7 |
| Anomaly injection, detector, storage/API | ALL | ✅ COMPLETED | WEEK 8 |
| Reproducible chaos inputs, correctness under failure, experiments | ALL | ✅ COMPLETED | WEEK 9 |
| Evaluation datasets, ground truth, optimization, resilience eval | ALL | ✅ COMPLETED | WEEK 10 |
| Final integration | ALL | ✅ COMPLETED | WEEK 11 |

</details>
