from datetime import datetime, timedelta
from typing import Dict, List, Optional
import json
import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .agents import execute_agent, execute_full_pipeline
from .ai_service import generate_passenger_message, generate_recovery_brief, get_ai_status
from .database import get_connection, init_db, rows_to_dicts, seed_db
from .models import (
    AgentRunRequest,
    DisruptionCreateRequest,
    DisruptionStatusRequest,
    FlightCreateRequest,
    FlightUpdateRequest,
    PassengerAssistRequest,
    RecommendationRequest,
)
from .recommendation import DEFAULT_WEIGHTS, compute_recommendations

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

app = FastAPI(
    title="AeroNexus API",
    description="Intelligent Airport Disruption Management and Recovery Using Generative AI and Multi-Agent Systems",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend")


@app.on_event("startup")
def startup_event() -> None:
    init_db()
    seed_db(force=False)


def _deserialize_disruption(row: Dict) -> Dict:
    row["affected_flights"] = json.loads(row["affected_flights"]) if isinstance(row["affected_flights"], str) else row["affected_flights"]
    row["weather_metrics"] = json.loads(row["weather_metrics"]) if row.get("weather_metrics") else None
    return row


def _deserialize_agent(row: Dict) -> Dict:
    row["responsibilities"] = json.loads(row["responsibilities"]) if isinstance(row["responsibilities"], str) else row["responsibilities"]
    row["capabilities"] = json.loads(row["capabilities"]) if isinstance(row["capabilities"], str) else row["capabilities"]
    return row


# ---------------------------------------------------------------------------
# Health & System Config
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health_check() -> Dict:
    return {
        "status": "ok",
        "service": "AeroNexus",
        "data_mode": "simulated_demo_dataset",
        "ai": get_ai_status(),
        "timestamp": datetime.now().strftime("%Y-%m-%dT%H:%M:%S"),
    }


@app.post("/api/demo/reset")
def reset_demo() -> Dict:
    seed_db(force=True)
    return {"status": "ok", "message": "Simulated demo dataset reset to initial state."}


# ---------------------------------------------------------------------------
# Dashboard Summary
# ---------------------------------------------------------------------------
@app.get("/api/dashboard/summary")
def dashboard_summary() -> Dict:
    conn = get_connection()
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights ORDER BY scheduled_departure").fetchall())
    disruptions = [_deserialize_disruption(r) for r in rows_to_dicts(conn.execute("SELECT * FROM disruptions ORDER BY detected_at DESC").fetchall())]
    weather = rows_to_dicts(conn.execute("SELECT * FROM weather_conditions").fetchall())
    agents = [_deserialize_agent(r) for r in rows_to_dicts(conn.execute("SELECT * FROM agents ORDER BY id").fetchall())]
    conn.close()

    total = len(flights)
    on_time = sum(1 for f in flights if f["status"] == "On Time")
    boarding = sum(1 for f in flights if f["status"] == "Boarding")
    departed = sum(1 for f in flights if f["status"] == "Departed")
    delayed = sum(1 for f in flights if f["status"] == "Delayed")
    cancelled = sum(1 for f in flights if f["status"] == "Cancelled")
    active_disruptions = sum(1 for d in disruptions if d["status"] in ("Active", "Monitoring"))
    critical_disruptions = sum(1 for d in disruptions if d["status"] == "Active" and d["severity"] == "Critical")

    avg_delay = round(
        sum(f["delay_minutes"] for f in flights if f["delay_minutes"] > 0) / max(sum(1 for f in flights if f["delay_minutes"] > 0), 1),
        1,
    )
    impacted_passengers = sum(f["booked_passengers"] for f in flights if f["status"] in ("Cancelled", "Delayed"))
    total_available_seats = sum(f["available_seats"] for f in flights if f["status"] in ("On Time", "Boarding", "Delayed"))

    if critical_disruptions > 0 or cancelled >= 3:
        ops_status = "Degraded — Active Recovery"
        ops_level = "warning"
    elif active_disruptions >= 3 or delayed >= 6:
        ops_status = "Elevated Caution"
        ops_level = "caution"
    else:
        ops_status = "Nominal Operations"
        ops_level = "optimal"

    # Delay distribution by airline
    airline_stats: Dict[str, Dict[str, int]] = {}
    for f in flights:
        a = f["airline"]
        airline_stats.setdefault(a, {"on_time": 0, "delayed": 0, "cancelled": 0, "total_delay": 0})
        if f["status"] == "Cancelled":
            airline_stats[a]["cancelled"] += 1
        elif f["status"] == "Delayed":
            airline_stats[a]["delayed"] += 1
            airline_stats[a]["total_delay"] += f["delay_minutes"]
        else:
            airline_stats[a]["on_time"] += 1

    # Hourly departure volume & delays
    hourly_buckets: Dict[str, Dict[str, int]] = {}
    for f in flights:
        hr = f["scheduled_departure"][11:13] + ":00"
        hourly_buckets.setdefault(hr, {"on_time": 0, "delayed": 0, "cancelled": 0})
        if f["status"] == "Cancelled":
            hourly_buckets[hr]["cancelled"] += 1
        elif f["status"] == "Delayed":
            hourly_buckets[hr]["delayed"] += 1
        else:
            hourly_buckets[hr]["on_time"] += 1
    hourly_series = [{"hour": h, **hourly_buckets[h]} for h in sorted(hourly_buckets.keys())]

    # Corridor load (destination breakdown)
    corridor_counts: Dict[str, int] = {}
    for f in flights:
        corridor_counts[f["destination_code"]] = corridor_counts.get(f["destination_code"], 0) + 1

    return {
        "data_mode": "simulated",
        "kpis": {
            "total_flights": total,
            "on_time_flights": on_time + boarding + departed,
            "on_time_strict": on_time,
            "boarding_flights": boarding,
            "departed_flights": departed,
            "delayed_flights": delayed,
            "cancelled_flights": cancelled,
            "active_disruptions": active_disruptions,
            "critical_disruptions": critical_disruptions,
            "average_delay_minutes": avg_delay,
            "impacted_passengers": impacted_passengers,
            "total_available_seats": total_available_seats,
            "on_time_rate_pct": round(((on_time + boarding + departed) / max(total, 1)) * 100, 1),
            "active_agents": sum(1 for a in agents if a["status"] in ("Active", "Processing", "Monitoring")),
            "total_agents": len(agents),
        },
        "operational_status": {
            "label": ops_status,
            "level": ops_level,
            "primary_hub": "DEL — Indira Gandhi International (Simulated)",
            "runway_config": "29R/11L Departures · 28/10 Arrivals",
        },
        "charts": {
            "status_distribution": {
                "On Time": on_time,
                "Boarding": boarding,
                "Departed": departed,
                "Delayed": delayed,
                "Cancelled": cancelled,
            },
            "airline_performance": airline_stats,
            "hourly_operations": hourly_series,
            "corridor_volume": corridor_counts,
        },
        "recent_disruptions": disruptions[:4],
        "weather_alerts": [w for w in weather if w["alert_level"] != "Normal"],
        "ai_status": get_ai_status(),
    }


@app.get("/api/dashboard/brief")
async def dashboard_ai_brief() -> Dict:
    summary = dashboard_summary()
    return await generate_recovery_brief(summary["kpis"], summary["recent_disruptions"])


# ---------------------------------------------------------------------------
# Flights CRUD & Search
# ---------------------------------------------------------------------------
@app.get("/api/flights")
def list_flights(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    airline: Optional[str] = Query(default=None),
    destination: Optional[str] = Query(default=None),
    terminal: Optional[str] = Query(default=None),
) -> Dict:
    conn = get_connection()
    query = "SELECT * FROM flights WHERE 1=1"
    params: List = []
    if status and status != "All":
        query += " AND status = ?"
        params.append(status)
    if airline and airline != "All":
        query += " AND airline = ?"
        params.append(airline)
    if destination and destination != "All":
        query += " AND destination_code = ?"
        params.append(destination.upper())
    if terminal and terminal != "All":
        query += " AND terminal = ?"
        params.append(terminal)
    if search:
        like = f"%{search.strip()}%"
        query += " AND (flight_number LIKE ? OR airline LIKE ? OR origin_code LIKE ? OR origin_city LIKE ? OR destination_code LIKE ? OR destination_city LIKE ? OR gate LIKE ?)"
        params.extend([like] * 7)
    query += " ORDER BY scheduled_departure ASC"
    flights = rows_to_dicts(conn.execute(query, params).fetchall())
    all_meta = rows_to_dicts(conn.execute("SELECT DISTINCT airline, destination_code, destination_city, terminal FROM flights ORDER BY airline").fetchall())
    conn.close()

    return {
        "count": len(flights),
        "flights": flights,
        "filters": {
            "airlines": sorted({r["airline"] for r in all_meta}),
            "destinations": sorted({r["destination_code"]: r["destination_city"] for r in all_meta}.items()),
            "terminals": sorted({r["terminal"] for r in all_meta}),
        },
    }


@app.get("/api/flights/{flight_number}")
def get_flight(flight_number: str) -> Dict:
    conn = get_connection()
    row = conn.execute("SELECT * FROM flights WHERE UPPER(flight_number) = UPPER(?)", (flight_number.strip(),)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail=f"Flight '{flight_number.upper()}' not found in the simulated schedule.")
    flight = dict(row)
    disruptions = [
        _deserialize_disruption(d)
        for d in rows_to_dicts(conn.execute("SELECT * FROM disruptions").fetchall())
        if flight["flight_number"] in json.loads(d["affected_flights"])
    ]
    weather = conn.execute("SELECT * FROM weather_conditions WHERE airport_code = ?", (flight["destination_code"],)).fetchone()
    conn.close()
    return {
        "flight": flight,
        "disruptions": disruptions,
        "destination_weather": dict(weather) if weather else None,
    }


@app.post("/api/flights", status_code=201)
def create_flight(payload: FlightCreateRequest) -> Dict:
    if payload.available_seats > payload.total_seats:
        raise HTTPException(status_code=400, detail="Available seats cannot exceed total seats.")
    conn = get_connection()
    exists = conn.execute("SELECT 1 FROM flights WHERE flight_number = ?", (payload.flight_number,)).fetchone()
    if exists:
        conn.close()
        raise HTTPException(status_code=409, detail=f"Flight {payload.flight_number} already exists.")
    try:
        dep_dt = datetime.strptime(payload.scheduled_departure[:16], "%Y-%m-%dT%H:%M")
        arr_dt = datetime.strptime(payload.scheduled_arrival[:16], "%Y-%m-%dT%H:%M")
    except ValueError:
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid date/time format. Use YYYY-MM-DDTHH:MM.")
    est_dep = (dep_dt + timedelta(minutes=payload.delay_minutes)).strftime("%Y-%m-%dT%H:%M")
    est_arr = (arr_dt + timedelta(minutes=payload.delay_minutes)).strftime("%Y-%m-%dT%H:%M")
    booked = payload.total_seats - payload.available_seats

    conn.execute("""
        INSERT INTO flights (
            flight_number, airline, aircraft, origin_code, origin_city,
            destination_code, destination_city, scheduled_departure,
            scheduled_arrival, estimated_departure, estimated_arrival,
            delay_minutes, total_seats, available_seats, booked_passengers,
            gate, terminal, status, fare_tier, disruption_reason
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        payload.flight_number, payload.airline, payload.aircraft,
        payload.origin_code, payload.origin_city, payload.destination_code,
        payload.destination_city, payload.scheduled_departure[:16],
        payload.scheduled_arrival[:16], est_dep, est_arr,
        payload.delay_minutes, payload.total_seats, payload.available_seats,
        booked, payload.gate, payload.terminal, payload.status,
        payload.fare_tier, payload.disruption_reason,
    ))
    conn.commit()
    created = dict(conn.execute("SELECT * FROM flights WHERE flight_number = ?", (payload.flight_number,)).fetchone())
    conn.close()
    return {"message": f"Flight {payload.flight_number} added successfully.", "flight": created}


@app.patch("/api/flights/{flight_number}")
def update_flight(flight_number: str, payload: FlightUpdateRequest) -> Dict:
    conn = get_connection()
    row = conn.execute("SELECT * FROM flights WHERE UPPER(flight_number) = UPPER(?)", (flight_number.strip(),)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail=f"Flight '{flight_number}' not found.")
    flight = dict(row)

    new_status = payload.status if payload.status is not None else flight["status"]
    new_delay = payload.delay_minutes if payload.delay_minutes is not None else flight["delay_minutes"]
    if new_status == "On Time":
        new_delay = 0
    new_seats = payload.available_seats if payload.available_seats is not None else flight["available_seats"]
    if new_seats > flight["total_seats"]:
        conn.close()
        raise HTTPException(status_code=400, detail="Available seats cannot exceed total aircraft capacity.")
    if new_status == "Cancelled":
        new_seats = 0
    new_gate = payload.gate if payload.gate is not None else flight["gate"]
    new_reason = payload.disruption_reason if payload.disruption_reason is not None else flight["disruption_reason"]

    dep_dt = datetime.strptime(flight["scheduled_departure"][:16], "%Y-%m-%dT%H:%M")
    arr_dt = datetime.strptime(flight["scheduled_arrival"][:16], "%Y-%m-%dT%H:%M")
    est_dep = (dep_dt + timedelta(minutes=new_delay)).strftime("%Y-%m-%dT%H:%M")
    est_arr = (arr_dt + timedelta(minutes=new_delay)).strftime("%Y-%m-%dT%H:%M")

    conn.execute("""
        UPDATE flights
        SET status = ?, delay_minutes = ?, available_seats = ?,
            estimated_departure = ?, estimated_arrival = ?,
            gate = ?, disruption_reason = ?
        WHERE id = ?
    """, (new_status, new_delay, new_seats, est_dep, est_arr, new_gate, new_reason, flight["id"]))
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM flights WHERE id = ?", (flight["id"],)).fetchone())
    conn.close()
    return {"message": f"Flight {updated['flight_number']} updated to {new_status}.", "flight": updated}


# ---------------------------------------------------------------------------
# Disruptions & Weather
# ---------------------------------------------------------------------------
@app.get("/api/disruptions")
def list_disruptions(
    disruption_type: Optional[str] = Query(default=None, alias="type"),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
) -> Dict:
    conn = get_connection()
    query = "SELECT * FROM disruptions WHERE 1=1"
    params: List = []
    if disruption_type and disruption_type != "All":
        query += " AND type = ?"
        params.append(disruption_type)
    if severity and severity != "All":
        query += " AND severity = ?"
        params.append(severity)
    if status and status != "All":
        query += " AND status = ?"
        params.append(status)
    query += " ORDER BY CASE severity WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END, detected_at DESC"
    disruptions = [_deserialize_disruption(r) for r in rows_to_dicts(conn.execute(query, params).fetchall())]
    weather = rows_to_dicts(conn.execute("SELECT * FROM weather_conditions ORDER BY CASE alert_level WHEN 'Severe' THEN 1 WHEN 'Warning' THEN 2 WHEN 'Advisory' THEN 3 ELSE 4 END").fetchall())
    conn.close()
    return {"count": len(disruptions), "disruptions": disruptions, "weather": weather}


@app.post("/api/disruptions", status_code=201)
def create_disruption(payload: DisruptionCreateRequest) -> Dict:
    conn = get_connection()
    now = datetime.now()
    count = conn.execute("SELECT COUNT(*) FROM disruptions").fetchone()[0] + 1
    code = f"DSP-{now.year}-{count:03d}"
    flights_clean = [f.strip().upper() for f in payload.affected_flights if f.strip()]
    conn.execute("""
        INSERT INTO disruptions (
            code, type, severity, title, description, affected_flights,
            airport_code, detected_at, estimated_resolution, suggested_response, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')
    """, (
        code, payload.type, payload.severity, payload.title, payload.description,
        json.dumps(flights_clean), payload.airport_code.upper(),
        now.strftime("%Y-%m-%dT%H:%M"),
        (now + timedelta(minutes=payload.estimated_resolution_minutes)).strftime("%Y-%m-%dT%H:%M"),
        payload.suggested_response,
    ))
    conn.execute("""
        INSERT INTO agent_logs (agent_key, level, message, related_flight, timestamp)
        VALUES ('flight_monitoring', 'ALERT', ?, ?, ?)
    """, (f"New disruption logged ({code}): {payload.title}", flights_clean[0] if flights_clean else None, now.strftime("%Y-%m-%dT%H:%M")))
    conn.commit()
    row = _deserialize_disruption(dict(conn.execute("SELECT * FROM disruptions WHERE code = ?", (code,)).fetchone()))
    conn.close()
    return {"message": f"Disruption {code} logged.", "disruption": row}


@app.patch("/api/disruptions/{code}")
def update_disruption_status(code: str, payload: DisruptionStatusRequest) -> Dict:
    conn = get_connection()
    row = conn.execute("SELECT * FROM disruptions WHERE code = ?", (code.upper(),)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail=f"Disruption {code} not found.")
    conn.execute("UPDATE disruptions SET status = ? WHERE code = ?", (payload.status, code.upper()))
    conn.execute("""
        INSERT INTO agent_logs (agent_key, level, message, related_flight, timestamp)
        VALUES ('recovery_coordination', 'INFO', ?, NULL, ?)
    """, (f"Disruption {code.upper()} status transitioned to {payload.status}.", datetime.now().strftime("%Y-%m-%dT%H:%M")))
    conn.commit()
    updated = _deserialize_disruption(dict(conn.execute("SELECT * FROM disruptions WHERE code = ?", (code.upper(),)).fetchone()))
    conn.close()
    return {"message": f"Disruption {code.upper()} marked as {payload.status}.", "disruption": updated}


# ---------------------------------------------------------------------------
# AI Recommendation Engine
# ---------------------------------------------------------------------------
@app.get("/api/recommendations/defaults")
def recommendation_defaults() -> Dict:
    return {"default_weights": DEFAULT_WEIGHTS}


@app.post("/api/recommendations")
def recommend_alternatives(payload: RecommendationRequest) -> Dict:
    conn = get_connection()
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights ORDER BY scheduled_departure").fetchall())
    source = next((f for f in flights if f["flight_number"].upper() == payload.flight_number), None)
    if not source:
        conn.close()
        raise HTTPException(status_code=404, detail=f"Flight '{payload.flight_number}' was not found. Please select a valid flight number.")

    raw_weights = payload.weights.model_dump() if payload.weights else None
    result = compute_recommendations(
        source=source,
        all_flights=flights,
        passenger_count=payload.passenger_count,
        preferred_airline=payload.preferred_airline,
        max_delay_tolerance=payload.max_delay_tolerance,
        prioritize_early_arrival=payload.prioritize_early_arrival,
        weights=raw_weights,
        top_n=3,
    )

    # Save top recommendations into history for reporting
    ai_info = get_ai_status()
    ts = datetime.now().strftime("%Y-%m-%dT%H:%M")
    for rec in result["recommendations"]:
        conn.execute("""
            INSERT INTO recommendations_history (
                source_flight, recommended_flight, suitability_score,
                score_breakdown, explanation, passengers_requested, ai_mode, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            source["flight_number"],
            rec["flight_number"],
            rec["suitability_score"],
            json.dumps(rec["score_breakdown"]),
            rec["explanation"],
            payload.passenger_count,
            ai_info["mode"],
            ts,
        ))
    conn.execute("""
        UPDATE agents
        SET tasks_completed = tasks_completed + 1,
            last_action = ?, last_updated = ?
        WHERE agent_key = 'recommendation'
    """, (f"Scored alternatives for {source['flight_number']} ({payload.passenger_count} pax). Top match: {result['recommendations'][0]['flight_number']} ({result['recommendations'][0]['suitability_score']}/100)." if result["recommendations"] else f"No eligible alternatives found for {source['flight_number']}.", ts))
    conn.commit()
    conn.close()

    return result


# ---------------------------------------------------------------------------
# Multi-Agent AI System
# ---------------------------------------------------------------------------
@app.get("/api/agents")
def list_agents() -> Dict:
    conn = get_connection()
    agents = [_deserialize_agent(r) for r in rows_to_dicts(conn.execute("SELECT * FROM agents ORDER BY id").fetchall())]
    logs = rows_to_dicts(conn.execute("SELECT * FROM agent_logs ORDER BY id DESC LIMIT 25").fetchall())
    conn.close()
    return {"agents": agents, "logs": logs}


@app.post("/api/agents/run")
def run_agents(payload: AgentRunRequest) -> Dict:
    try:
        if payload.agent_key:
            step = execute_agent(payload.agent_key, payload.focus_flight)
            return {"mode": "single", "result": step}
        pipeline = execute_full_pipeline(payload.focus_flight)
        return {"mode": "pipeline", "result": pipeline}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---------------------------------------------------------------------------
# Passenger Assistance
# ---------------------------------------------------------------------------
@app.post("/api/passenger/assist")
async def passenger_assist(payload: PassengerAssistRequest) -> Dict:
    conn = get_connection()
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights ORDER BY scheduled_departure").fetchall())
    source = next((f for f in flights if f["flight_number"].upper() == payload.flight_number), None)
    if not source:
        conn.close()
        raise HTTPException(status_code=404, detail=f"Flight '{payload.flight_number}' not found. Try AI-805, SG-8723, 6E-5018, or 6E-2045.")

    all_disruptions = [_deserialize_disruption(d) for d in rows_to_dicts(conn.execute("SELECT * FROM disruptions").fetchall())]
    linked_disruptions = [d for d in all_disruptions if source["flight_number"] in d["affected_flights"]]
    dest_weather = conn.execute("SELECT * FROM weather_conditions WHERE airport_code = ?", (source["destination_code"],)).fetchone()
    conn.close()

    rec_result = compute_recommendations(
        source=source,
        all_flights=flights,
        passenger_count=payload.passenger_count,
        top_n=3,
    )
    ai_msg = await generate_passenger_message(
        flight=source,
        disruptions=linked_disruptions,
        recommendations=rec_result["recommendations"],
        passenger_name=payload.passenger_name or "Valued Passenger",
        passenger_count=payload.passenger_count,
        special_needs=payload.special_needs,
    )

    return {
        "flight": source,
        "disruptions": linked_disruptions,
        "destination_weather": dict(dest_weather) if dest_weather else None,
        "recommendations": rec_result["recommendations"],
        "ai_assistance": ai_msg,
    }


# ---------------------------------------------------------------------------
# Reports & Analytics
# ---------------------------------------------------------------------------
@app.get("/api/reports/analytics")
def reports_analytics() -> Dict:
    conn = get_connection()
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights").fetchall())
    disruptions = [_deserialize_disruption(r) for r in rows_to_dicts(conn.execute("SELECT * FROM disruptions").fetchall())]
    history = rows_to_dicts(conn.execute("SELECT * FROM recommendations_history ORDER BY id DESC LIMIT 20").fetchall())
    conn.close()

    for h in history:
        h["score_breakdown"] = json.loads(h["score_breakdown"]) if isinstance(h["score_breakdown"], str) else h["score_breakdown"]

    # Disruption counts by type & severity
    by_type: Dict[str, int] = {}
    by_severity: Dict[str, int] = {}
    for d in disruptions:
        by_type[d["type"]] = by_type.get(d["type"], 0) + 1
        by_severity[d["severity"]] = by_severity.get(d["severity"], 0) + 1

    # Delay analysis per airline
    airline_delays: Dict[str, Dict] = {}
    for f in flights:
        a = f["airline"]
        airline_delays.setdefault(a, {"flights": 0, "delayed": 0, "cancelled": 0, "delay_sum": 0, "max_delay": 0})
        airline_delays[a]["flights"] += 1
        if f["status"] == "Delayed":
            airline_delays[a]["delayed"] += 1
            airline_delays[a]["delay_sum"] += f["delay_minutes"]
            airline_delays[a]["max_delay"] = max(airline_delays[a]["max_delay"], f["delay_minutes"])
        elif f["status"] == "Cancelled":
            airline_delays[a]["cancelled"] += 1

    airline_summary = [
        {
            "airline": a,
            "flights": v["flights"],
            "delayed": v["delayed"],
            "cancelled": v["cancelled"],
            "avg_delay": round(v["delay_sum"] / max(v["delayed"], 1), 1) if v["delayed"] else 0,
            "max_delay": v["max_delay"],
            "otp_pct": round(((v["flights"] - v["delayed"] - v["cancelled"]) / max(v["flights"], 1)) * 100, 1),
        }
        for a, v in sorted(airline_delays.items(), key=lambda x: -x[1]["flights"])
    ]

    # Delay buckets
    delay_buckets = {"0 min (On Time)": 0, "1–30 min": 0, "31–60 min": 0, "61–120 min": 0, "120+ min / Cancelled": 0}
    for f in flights:
        if f["status"] == "Cancelled":
            delay_buckets["120+ min / Cancelled"] += 1
        elif f["delay_minutes"] == 0:
            delay_buckets["0 min (On Time)"] += 1
        elif f["delay_minutes"] <= 30:
            delay_buckets["1–30 min"] += 1
        elif f["delay_minutes"] <= 60:
            delay_buckets["31–60 min"] += 1
        elif f["delay_minutes"] <= 120:
            delay_buckets["61–120 min"] += 1
        else:
            delay_buckets["120+ min / Cancelled"] += 1

    # Route impact
    route_impact: Dict[str, Dict] = {}
    for f in flights:
        r = f"{f['origin_code']}→{f['destination_code']}"
        route_impact.setdefault(r, {"route": r, "city": f["destination_city"], "total": 0, "disrupted": 0, "open_seats": 0, "impacted_pax": 0})
        route_impact[r]["total"] += 1
        route_impact[r]["open_seats"] += f["available_seats"]
        if f["status"] in ("Delayed", "Cancelled"):
            route_impact[r]["disrupted"] += 1
            route_impact[r]["impacted_pax"] += f["booked_passengers"]

    avg_rec_score = round(sum(h["suitability_score"] for h in history) / max(len(history), 1), 1) if history else 0.0

    return {
        "data_mode": "simulated",
        "overview": {
            "total_flights": len(flights),
            "total_disruptions": len(disruptions),
            "total_cancellations": sum(1 for f in flights if f["status"] == "Cancelled"),
            "cancellation_rate_pct": round(sum(1 for f in flights if f["status"] == "Cancelled") / max(len(flights), 1) * 100, 1),
            "delay_rate_pct": round(sum(1 for f in flights if f["status"] == "Delayed") / max(len(flights), 1) * 100, 1),
            "avg_recommendation_score": avg_rec_score,
            "total_recommendations_logged": len(history),
        },
        "disruptions_by_type": by_type,
        "disruptions_by_severity": by_severity,
        "delay_buckets": delay_buckets,
        "airline_summary": airline_summary,
        "route_impact": sorted(route_impact.values(), key=lambda x: (-x["disrupted"], -x["impacted_pax"])),
        "recommendation_history": history,
    }


# ---------------------------------------------------------------------------
# Static Frontend Mount (React.js + Chart.js SPA)
# ---------------------------------------------------------------------------
if os.path.isdir(os.path.join(FRONTEND_DIR, "static")):
    app.mount("/static", StaticFiles(directory=os.path.join(FRONTEND_DIR, "static")), name="static")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found.")
    index_path = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.isfile(index_path):
        return FileResponse(index_path)
    return {"message": "AeroNexus frontend not found. Build or check frontend/index.html."}
