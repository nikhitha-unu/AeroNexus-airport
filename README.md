# AeroNexus

**Intelligent Airport Disruption Management and Recovery Using Generative AI and Multi-Agent Systems**

AeroNexus is a modern, full-stack, responsive aviation operations platform designed as a **BTech Academic Capstone Project**. It detects simulated flight disruptions, analyzes operational and weather impacts, coordinates recovery across a **5-Agent Multi-Agent AI System**, ranks alternative flights using a **transparent 5-factor weighted recommendation engine**, and delivers **AI-generated passenger assistance messages**.

> **Important Academic Disclaimer:** All flights, schedules, delays, cancellations, disruptions, and weather metrics in this project are **simulated demonstration data** stored in a local SQLite database. AeroNexus does **not** claim to display live airline, radar, or ADS-B feeds.

---

## Key Features & Modules

1. **Home Page**
   - AeroNexus branding, dark navy & sky blue aviation hero section, simulated DEL Hub operations snapshot, project objectives, multi-agent flow diagram, and technology stack overview.
2. **Airport Dashboard**
   - Live SQLite-backed KPIs: total flights, on-time flights, delayed flights, cancelled flights, active disruptions, and hub operational status badge.
   - Interactive Chart.js visualizations: Hourly Flight Operations (stacked bar), Flight Status Breakdown (doughnut), and Corridor Volume (bar).
   - One-click **AI Ops Brief** generator (uses optional Gemini/OpenAI API or built-in simulated GenAI fallback).
3. **Flight Management**
   - Search and filter by flight number, airline, city/IATA code, status, destination, and terminal.
   - Add new simulated flights with input validation, edit flight status/delay/seat availability/gate, and jump straight to AI recovery for disrupted flights.
4. **Disruption Detection Center**
   - Tracks 5 disruption types: **Weather**, **Delay**, **Cancellation**, **Congestion**, and **Technical**.
   - Displays severity (`Critical`, `High`, `Medium`, `Low`), affected flights, weather metrics, and suggested recovery response.
   - Allows logging new simulated disruption events and transitioning incident status (`Active` → `Monitoring` → `Mitigated` → `Resolved`).
   - Displays simulated METAR-style weather station telemetry across major hubs.
5. **AI Recommendation System**
   - Python-based **5-factor weighted scoring algorithm** (weights are interactively adjustable and auto-normalized in the UI):
     - **Destination Match** (default `30%`)
     - **Seat Availability** (default `22%`)
     - **Departure Time Suitability** (default `20%`)
     - **Passenger Inconvenience** (default `15%`)
     - **Expected Delay** (default `13%`)
   - Excludes cancelled, departed, full, and non-matching corridor flights.
   - Outputs the **Top 3 ranked alternatives** with suitability scores (0–100), weighted point contributions, plain-English explanations, and a Chart.js **Multi-Criteria Radar Comparison**.
6. **Multi-Agent AI System**
   - Five specialized logical agents executing over the SQLite database:
     1. **Flight Monitoring Agent** — monitors flight schedules, delays, and cancellations.
     2. **Weather Analysis Agent** — analyzes hub weather alerts and correlates risk corridors.
     3. **Passenger Management Agent** — quantifies impacted passengers and calculates seat coverage ratios.
     4. **Recommendation Agent** — runs the 5-factor weighted recovery engine on priority disrupted flights.
     5. **Recovery Coordination Agent** — synthesizes all upstream outputs into a 3-tier phased recovery plan.
   - Execute any individual agent or run the **Full 5-Agent Collaborative Pipeline** and inspect the auditable Multi-Agent Activity Log.
7. **Passenger Assistance Portal**
   - Search any flight number (e.g., `AI-805`, `SG-8723`, `6E-5018`, `6E-2045`).
   - Displays current flight status, linked disruption details, destination weather, ranked alternative flights, and a personalized **AI-generated passenger assistance message** with copy-to-clipboard support.
8. **Reports & Analytics**
   - Disruption statistics by category and severity, delay duration buckets, airline OTP vs average delay charts, corridor disruption & recovery capacity table, and logged AI recommendation history.
   - Print / Export report support.

---

## Project Structure

```text
AeroNexus/
├── backend/
│   ├── __init__.py
│   ├── main.py              # FastAPI REST API, CORS, static mount, SPA routing
│   ├── database.py          # SQLite schema & realistic simulated seed dataset
│   ├── models.py            # Pydantic v2 validation schemas
│   ├── recommendation.py    # 5-factor weighted recommendation engine
│   ├── agents.py            # 5-Agent Multi-Agent AI system & pipeline runner
│   ├── ai_service.py        # Optional Gemini / OpenAI GenAI + offline fallback
│   └── aeronexus.db         # Auto-generated SQLite DB on startup
├── frontend/
│   ├── index.html           # Loads offline-ready React 18, Babel, Chart.js & app
│   └── static/
│       ├── css/
│       │   └── styles.css   # Aviation dark navy + sky blue responsive theme
│       ├── vendor/          # Bundled React 18, ReactDOM, Babel, Chart.js
│       └── js/
│           ├── icons.js     # Inline SVG aviation icon library
│           ├── api.js       # Fetch API client & formatting helpers
│           ├── charts.js    # Reusable Chart.js React wrapper
│           ├── app.js       # SPA router, navbar, sim banner, toasts, footer
│           └── pages/
│               ├── HomePage.js
│               ├── DashboardPage.js
│               ├── FlightsPage.js
│               ├── DisruptionsPage.js
│               ├── RecommendationsPage.js
│               ├── AgentsPage.js
│               ├── PassengerPage.js
│               └── ReportsPage.js
├── requirements.txt
├── .env.example
├── run.py                   # Convenient single-command launcher
└── README.md
```

---

## Setup & Run Instructions

### Prerequisites
- **Python 3.10+** (tested on Python 3.12)
- **No Node.js build step required!** React 18, ReactDOM, Babel, and Chart.js are bundled locally in `frontend/static/vendor/` so AeroNexus works cleanly offline during academic demos.

### 1. Create / Activate Virtual Environment
**Windows (PowerShell):**
```powershell
cd AeroNexus
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
cd AeroNexus
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Python Dependencies
```bash
pip install -r requirements.txt
```

### 3. (Optional) Configure Generative AI API Key
AeroNexus works **out of the box without any API key** using its built-in simulated Generative AI assistant. To enable live LLM generation:

```bash
cp .env.example .env
```
Edit `.env` and add **either**:
- `GEMINI_API_KEY=your_key_here` (uses `gemini-2.0-flash` by default)
- `OPENAI_API_KEY=your_key_here` (uses `gpt-4o-mini` by default)

### 4. Start the Application
```bash
python run.py
```
Open your browser at:
- **AeroNexus Web App:** `http://127.0.0.1:8000`
- **Interactive FastAPI Swagger Docs:** `http://127.0.0.1:8000/docs`

---

## Weighted Recommendation Formula

For each eligible alternative flight $c$ evaluated against a disrupted flight $s$:

$$\text{Score}(c) = \sum_{i=1}^{5} w_i \cdot S_i(c, s)$$

where the normalized weights satisfy $\sum w_i = 1.0$, and each sub-score $S_i \in [0, 100]$:

| Criterion | Default Weight | Scoring Logic |
| --- | ---: | --- |
| Destination Match | 30% | Exact origin & destination = 100; same destination = 72 |
| Seat Availability | 22% | Scales with open seats vs requested group size & surplus buffer |
| Departure Time Suitability | 20% | Ideal rebooking window +15 to +120 min after original departure |
| Passenger Inconvenience | 15% | Rewards same airline, same terminal, matching cabin tier, and nominal status |
| Expected Delay | 13% | 0 min delay = 100; decays cleanly against max delay tolerance |

---

## Resetting Demo Data
During a presentation, click **Reset Demo Data** in the top navigation ribbon (or call `POST /api/demo/reset`) to restore the original 37 simulated flights, 6 disruptions, 8 weather stations, and 5 agent states.

---

## Key API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check, data mode & AI provider status |
| `POST` | `/api/demo/reset` | Reset simulated SQLite dataset |
| `GET` | `/api/dashboard/summary` | Dashboard KPIs, chart data, operational status |
| `GET` | `/api/dashboard/brief` | AI-generated executive operations brief |
| `GET` | `/api/flights` | Search & filter flights |
| `POST` | `/api/flights` | Add a new simulated flight |
| `PATCH` | `/api/flights/{flight_number}` | Update flight status, delay, seats, gate |
| `GET` | `/api/disruptions` | Filter disruptions + weather telemetry |
| `POST` | `/api/disruptions` | Log a new simulated disruption |
| `PATCH` | `/api/disruptions/{code}` | Update disruption status |
| `POST` | `/api/recommendations` | Execute 5-factor weighted scoring (top 3) |
| `GET` | `/api/agents` | List all 5 AI agents + activity log |
| `POST` | `/api/agents/run` | Execute one agent or the full 5-agent pipeline |
| `POST` | `/api/passenger/assist` | Flight status, alternatives & AI passenger message |
| `GET` | `/api/reports/analytics` | Disruption, delay, OTP & recommendation history |
