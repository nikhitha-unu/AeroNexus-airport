from datetime import datetime
from typing import Dict, List, Optional
import json

from .database import get_connection, rows_to_dicts
from .recommendation import compute_recommendations


def _now_iso() -> str:
    return datetime.now().strftime("%Y-%m-%dT%H:%M")


def _update_agent_state(agent_key: str, last_action: str, status: str = "Active", log_level: str = "INFO", related_flight: Optional[str] = None) -> None:
    conn = get_connection()
    cur = conn.cursor()
    ts = _now_iso()
    cur.execute("""
        UPDATE agents
        SET status = ?, tasks_completed = tasks_completed + 1,
            last_action = ?, last_updated = ?
        WHERE agent_key = ?
    """, (status, last_action, ts, agent_key))
    cur.execute("""
        INSERT INTO agent_logs (agent_key, level, message, related_flight, timestamp)
        VALUES (?, ?, ?, ?, ?)
    """, (agent_key, log_level, last_action, related_flight, ts))
    conn.commit()
    conn.close()


def run_flight_monitoring_agent(focus_flight: Optional[str] = None) -> Dict:
    conn = get_connection()
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights ORDER BY scheduled_departure").fetchall())
    conn.close()

    total = len(flights)
    delayed = [f for f in flights if f["status"] == "Delayed"]
    cancelled = [f for f in flights if f["status"] == "Cancelled"]
    on_time = [f for f in flights if f["status"] in ("On Time", "Boarding", "Departed")]
    high_delay = [f for f in delayed if f["delay_minutes"] >= 60]

    findings = {
        "total_monitored": total,
        "on_time_count": len(on_time),
        "delayed_count": len(delayed),
        "cancelled_count": len(cancelled),
        "high_delay_flights": [f["flight_number"] for f in high_delay],
        "cancelled_flights": [f["flight_number"] for f in cancelled],
        "on_time_rate_pct": round((len(on_time) / max(total, 1)) * 100, 1),
    }

    if focus_flight:
        match = next((f for f in flights if f["flight_number"] == focus_flight.upper()), None)
        if match:
            findings["focus_flight_status"] = {
                "flight_number": match["flight_number"],
                "status": match["status"],
                "delay_minutes": match["delay_minutes"],
                "gate": f"{match['terminal']}/{match['gate']}",
            }

    action_msg = (
        f"Scanned {total} flights: {len(on_time)} nominal ({findings['on_time_rate_pct']}%), "
        f"{len(delayed)} delayed ({len(high_delay)} ≥60 min), {len(cancelled)} cancelled."
    )
    level = "ALERT" if cancelled else "WARNING" if high_delay else "SUCCESS"
    _update_agent_state("flight_monitoring", action_msg, "Active", level, focus_flight)
    return {"agent_key": "flight_monitoring", "agent_name": "Flight Monitoring Agent", "summary": action_msg, "findings": findings, "timestamp": _now_iso()}


def run_weather_analysis_agent(focus_flight: Optional[str] = None) -> Dict:
    conn = get_connection()
    weather = rows_to_dicts(conn.execute("SELECT * FROM weather_conditions").fetchall())
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights").fetchall())
    conn.close()

    severe = [w for w in weather if w["alert_level"] == "Severe"]
    warning = [w for w in weather if w["alert_level"] == "Warning"]
    advisory = [w for w in weather if w["alert_level"] == "Advisory"]
    risk_codes = {w["airport_code"] for w in (severe + warning)}
    impacted_flights = [f["flight_number"] for f in flights if f["destination_code"] in risk_codes or f["origin_code"] in risk_codes]

    findings = {
        "airports_analyzed": len(weather),
        "severe_stations": [{"code": w["airport_code"], "city": w["city"], "condition": w["condition"], "wind_knots": w["wind_knots"], "visibility_km": w["visibility_km"]} for w in severe],
        "warning_stations": [{"code": w["airport_code"], "city": w["city"], "condition": w["condition"], "visibility_km": w["visibility_km"]} for w in warning],
        "advisory_count": len(advisory),
        "corridor_flights_at_risk": impacted_flights,
    }

    action_msg = (
        f"Evaluated {len(weather)} hub stations: {len(severe)} Severe ({', '.join(w['airport_code'] for w in severe) or 'None'}), "
        f"{len(warning)} Warning ({', '.join(w['airport_code'] for w in warning) or 'None'}); "
        f"{len(impacted_flights)} flight(s) flagged in weather-risk corridors."
    )
    level = "ALERT" if severe else "WARNING" if warning else "SUCCESS"
    _update_agent_state("weather_analysis", action_msg, "Active", level, focus_flight)
    return {"agent_key": "weather_analysis", "agent_name": "Weather Analysis Agent", "summary": action_msg, "findings": findings, "timestamp": _now_iso()}


def run_passenger_management_agent(focus_flight: Optional[str] = None) -> Dict:
    conn = get_connection()
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights").fetchall())
    conn.close()

    disrupted = [f for f in flights if f["status"] in ("Cancelled", "Delayed")]
    if focus_flight:
        focus_match = [f for f in flights if f["flight_number"] == focus_flight.upper()]
        if focus_match:
            disrupted = focus_match + [f for f in disrupted if f["flight_number"] != focus_flight.upper()]

    cancelled_pax = sum(f["booked_passengers"] for f in disrupted if f["status"] == "Cancelled")
    delayed_pax = sum(f["booked_passengers"] for f in disrupted if f["status"] == "Delayed")

    # Compute available replacement seat supply by destination
    supply_by_dest: Dict[str, int] = {}
    for f in flights:
        if f["status"] in ("On Time", "Boarding", "Delayed"):
            supply_by_dest[f["destination_code"]] = supply_by_dest.get(f["destination_code"], 0) + f["available_seats"]

    cohort_analysis = []
    for f in disrupted:
        if f["status"] == "Cancelled" or f["delay_minutes"] >= 45:
            dest = f["destination_code"]
            other_seats = supply_by_dest.get(dest, 0) - (0 if f["status"] == "Cancelled" else f["available_seats"])
            cohort_analysis.append({
                "flight_number": f["flight_number"],
                "route": f"{f['origin_code']}→{dest}",
                "status": f["status"],
                "passengers": f["booked_passengers"],
                "alternate_seats_available": max(0, other_seats),
                "coverage_ratio_pct": round(min(100.0, (max(0, other_seats) / max(f["booked_passengers"], 1)) * 100), 1),
                "priority": "Critical" if f["status"] == "Cancelled" else "High" if f["delay_minutes"] >= 60 else "Medium",
            })

    action_msg = (
        f"Quantified {cancelled_pax + delayed_pax} impacted passengers "
        f"({cancelled_pax} cancelled, {delayed_pax} delayed) across {len(disrupted)} disrupted flights."
    )
    level = "WARNING" if cancelled_pax > 0 else "INFO"
    _update_agent_state("passenger_management", action_msg, "Active", level, focus_flight)
    return {
        "agent_key": "passenger_management",
        "agent_name": "Passenger Management Agent",
        "summary": action_msg,
        "findings": {
            "cancelled_passengers": cancelled_pax,
            "delayed_passengers": delayed_pax,
            "total_impacted_passengers": cancelled_pax + delayed_pax,
            "priority_cohorts": cohort_analysis,
        },
        "timestamp": _now_iso(),
    }


def run_recommendation_agent(focus_flight: Optional[str] = None) -> Dict:
    conn = get_connection()
    flights = rows_to_dicts(conn.execute("SELECT * FROM flights ORDER BY scheduled_departure").fetchall())
    conn.close()

    targets = []
    if focus_flight:
        match = next((f for f in flights if f["flight_number"] == focus_flight.upper()), None)
        if match:
            targets = [match]
    if not targets:
        targets = [f for f in flights if f["status"] == "Cancelled" or f["delay_minutes"] >= 60]

    recommendations_map = []
    for t in targets[:5]:
        result = compute_recommendations(t, flights, passenger_count=min(25, max(1, t["booked_passengers"] // 8)), top_n=3)
        top = result["recommendations"]
        recommendations_map.append({
            "source_flight": t["flight_number"],
            "route": f"{t['origin_code']}→{t['destination_code']}",
            "status": t["status"],
            "top_recommendations": [
                {
                    "flight_number": r["flight_number"],
                    "airline": r["airline"],
                    "score": r["suitability_score"],
                    "available_seats": r["available_seats"],
                    "delay_minutes": r["delay_minutes"],
                    "departure": r["estimated_departure"],
                }
                for r in top
            ],
        })

    action_msg = (
        f"Evaluated {len(recommendations_map)} priority disrupted flight(s) with 5-factor weighted scoring; "
        f"ranked {sum(len(x['top_recommendations']) for x in recommendations_map)} optimal alternative options."
    )
    _update_agent_state("recommendation", action_msg, "Active", "SUCCESS", focus_flight)
    return {
        "agent_key": "recommendation",
        "agent_name": "Recommendation Agent",
        "summary": action_msg,
        "findings": {"plans_generated": recommendations_map},
        "timestamp": _now_iso(),
    }


def run_recovery_coordination_agent(
    focus_flight: Optional[str] = None,
    upstream: Optional[List[Dict]] = None,
) -> Dict:
    conn = get_connection()
    disruptions = rows_to_dicts(conn.execute("SELECT * FROM disruptions WHERE status IN ('Active','Monitoring')").fetchall())
    conn.close()

    critical = [d for d in disruptions if d["severity"] == "Critical"]
    high = [d for d in disruptions if d["severity"] == "High"]
    medium_low = [d for d in disruptions if d["severity"] in ("Medium", "Low")]

    action_plan = [
        {
            "phase": "Immediate (0–30 min)",
            "priority": "Critical",
            "actions": [
                f"{d['title']}: {d['suggested_response']}" for d in (critical + high)[:3]
            ] or ["Maintain standard gate turnarounds and A-CDM slot adherence."],
        },
        {
            "phase": "Short-Term (30–120 min)",
            "priority": "Elevated",
            "actions": [
                "Batch-issue automated passenger rebooking advisories with top-3 AI flight alternatives.",
                "Activate reserve ground staff at Terminal 3 transfer desks and baggage re-tag lanes.",
                "Coordinate slot re-sequencing with ATC for Runway 29R departure bank.",
            ],
        },
        {
            "phase": "Monitoring (2–6 hrs)",
            "priority": "Routine",
            "actions": [
                f"{d['title']} — continue monitoring weather/resolution window." for d in medium_low[:2]
            ] or ["Track post-recovery on-time performance (OTP) restoration toward >85%."],
        },
    ]

    action_msg = (
        f"Synthesized {len(disruptions)} active/monitoring disruption(s) "
        f"({len(critical)} Critical, {len(high)} High) into a phased 3-tier recovery action plan."
    )
    _update_agent_state("recovery_coordination", action_msg, "Active", "SUCCESS", focus_flight)
    return {
        "agent_key": "recovery_coordination",
        "agent_name": "Recovery Coordination Agent",
        "summary": action_msg,
        "findings": {
            "active_disruptions_coordinated": len(disruptions),
            "upstream_agents_synced": len(upstream) if upstream else 4,
            "action_plan": action_plan,
        },
        "timestamp": _now_iso(),
    }


def execute_agent(agent_key: str, focus_flight: Optional[str] = None) -> Dict:
    runners = {
        "flight_monitoring": run_flight_monitoring_agent,
        "weather_analysis": run_weather_analysis_agent,
        "passenger_management": run_passenger_management_agent,
        "recommendation": run_recommendation_agent,
        "recovery_coordination": run_recovery_coordination_agent,
    }
    if agent_key not in runners:
        raise ValueError(f"Unknown agent_key: {agent_key}")
    return runners[agent_key](focus_flight=focus_flight)


def execute_full_pipeline(focus_flight: Optional[str] = None) -> Dict:
    steps = [
        run_flight_monitoring_agent(focus_flight),
        run_weather_analysis_agent(focus_flight),
        run_passenger_management_agent(focus_flight),
        run_recommendation_agent(focus_flight),
    ]
    coord = run_recovery_coordination_agent(focus_flight, upstream=steps)
    steps.append(coord)
    return {
        "pipeline_status": "Completed",
        "focus_flight": focus_flight,
        "executed_at": _now_iso(),
        "agents_executed": len(steps),
        "steps": steps,
    }
