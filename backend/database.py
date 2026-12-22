from datetime import datetime, timedelta
from typing import Dict, List, Optional
import json
import os
import sqlite3

DB_PATH = os.path.join(os.path.dirname(__file__), "aeronexus.db")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS flights (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            flight_number TEXT UNIQUE NOT NULL,
            airline TEXT NOT NULL,
            aircraft TEXT NOT NULL,
            origin_code TEXT NOT NULL,
            origin_city TEXT NOT NULL,
            destination_code TEXT NOT NULL,
            destination_city TEXT NOT NULL,
            scheduled_departure TEXT NOT NULL,
            scheduled_arrival TEXT NOT NULL,
            estimated_departure TEXT NOT NULL,
            estimated_arrival TEXT NOT NULL,
            delay_minutes INTEGER NOT NULL DEFAULT 0,
            total_seats INTEGER NOT NULL,
            available_seats INTEGER NOT NULL,
            booked_passengers INTEGER NOT NULL,
            gate TEXT NOT NULL,
            terminal TEXT NOT NULL,
            status TEXT NOT NULL,
            fare_tier TEXT NOT NULL DEFAULT 'Standard',
            disruption_reason TEXT
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS disruptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            type TEXT NOT NULL,
            severity TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            affected_flights TEXT NOT NULL,
            airport_code TEXT NOT NULL,
            detected_at TEXT NOT NULL,
            estimated_resolution TEXT NOT NULL,
            suggested_response TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Active',
            weather_metrics TEXT
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS weather_conditions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            airport_code TEXT UNIQUE NOT NULL,
            city TEXT NOT NULL,
            condition TEXT NOT NULL,
            temperature_c REAL NOT NULL,
            wind_knots INTEGER NOT NULL,
            visibility_km REAL NOT NULL,
            precipitation_mm REAL NOT NULL,
            pressure_hpa INTEGER NOT NULL,
            alert_level TEXT NOT NULL,
            impact_summary TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS agents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            agent_key TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            status TEXT NOT NULL,
            health_score INTEGER NOT NULL,
            tasks_completed INTEGER NOT NULL,
            avg_latency_ms INTEGER NOT NULL,
            responsibilities TEXT NOT NULL,
            capabilities TEXT NOT NULL,
            last_action TEXT NOT NULL,
            last_updated TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS agent_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            agent_key TEXT NOT NULL,
            level TEXT NOT NULL,
            message TEXT NOT NULL,
            related_flight TEXT,
            timestamp TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS recommendations_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            source_flight TEXT NOT NULL,
            recommended_flight TEXT NOT NULL,
            suitability_score REAL NOT NULL,
            score_breakdown TEXT NOT NULL,
            explanation TEXT NOT NULL,
            passengers_requested INTEGER NOT NULL,
            ai_mode TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


def _iso(base: datetime, minutes_offset: int) -> str:
    return (base + timedelta(minutes=minutes_offset)).strftime("%Y-%m-%dT%H:%M")


def seed_db(force: bool = False) -> None:
    conn = get_connection()
    cur = conn.cursor()

    existing_flights = cur.execute("SELECT COUNT(*) FROM flights").fetchone()[0]
    if existing_flights > 0 and not force:
        conn.close()
        return

    if force:
        for tbl in [
            "flights",
            "disruptions",
            "weather_conditions",
            "agents",
            "agent_logs",
            "recommendations_history",
        ]:
            cur.execute(f"DELETE FROM {tbl}")

    now = datetime.now().replace(minute=(datetime.now().minute // 15) * 15, second=0, microsecond=0)

    # Rich simulated flight dataset centered on DEL (Indira Gandhi International, New Delhi)
    # Multiple flights per major corridor so the Recommendation Engine always finds realistic alternatives.
    flights_data = [
        # DEL -> BOM (Mumbai) corridor - 5 flights
        ("AI-805", "Air India", "Airbus A321neo", "DEL", "New Delhi", "BOM", "Mumbai", 30, 165, 120, 180, 0, 180, "A04", "T3", "Cancelled", "Full Service", "Severe convective thunderstorm cell over BOM approach corridor."),
        ("6E-2101", "IndiGo", "Airbus A320neo", "DEL", "New Delhi", "BOM", "Mumbai", 90, 225, 0, 186, 46, 140, "B12", "T2", "On Time", "Value", None),
        ("UK-945", "Vistara", "Airbus A321neo", "DEL", "New Delhi", "BOM", "Mumbai", 135, 270, 15, 188, 52, 136, "A08", "T3", "Delayed", "Premium", "Minor ATC flow-control spacing from Mumbai arrivals."),
        ("QP-1124", "Akasa Air", "Boeing 737 MAX 8", "DEL", "New Delhi", "BOM", "Mumbai", 195, 330, 0, 189, 68, 121, "C03", "T2", "On Time", "Value", None),
        ("AI-887", "Air India", "Boeing 787-8", "DEL", "New Delhi", "BOM", "Mumbai", 255, 390, 0, 256, 94, 162, "A11", "T3", "On Time", "Full Service", None),
        ("SG-8169", "SpiceJet", "Boeing 737-800", "DEL", "New Delhi", "BOM", "Mumbai", 60, 195, 85, 186, 22, 164, "C07", "T1", "Delayed", "Value", "Late inbound aircraft turnaround due to Mumbai weather."),

        # DEL -> BLR (Bengaluru) corridor - 5 flights
        ("6E-5018", "IndiGo", "Airbus A321neo", "DEL", "New Delhi", "BLR", "Bengaluru", 45, 215, 110, 222, 14, 208, "B05", "T2", "Delayed", "Value", "Hydraulic pressure sensor inspection required prior to pushback."),
        ("AI-506", "Air India", "Airbus A320neo", "DEL", "New Delhi", "BLR", "Bengaluru", 105, 275, 0, 180, 58, 122, "A02", "T3", "On Time", "Full Service", None),
        ("UK-819", "Vistara", "Airbus A320neo", "DEL", "New Delhi", "BLR", "Bengaluru", 150, 320, 0, 164, 41, 123, "A06", "T3", "On Time", "Premium", None),
        ("QP-1305", "Akasa Air", "Boeing 737 MAX 8", "DEL", "New Delhi", "BLR", "Bengaluru", 210, 380, 20, 189, 73, 116, "C01", "T2", "Delayed", "Value", "Slot re-sequencing due to Runway 29R congestion."),
        ("IX-1240", "Air India Express", "Boeing 737-800", "DEL", "New Delhi", "BLR", "Bengaluru", 270, 440, 0, 186, 82, 104, "B14", "T3", "On Time", "Value", None),

        # DEL -> HYD (Hyderabad) corridor - 4 flights
        ("SG-8723", "SpiceJet", "Boeing 737-800", "DEL", "New Delhi", "HYD", "Hyderabad", 15, 155, 0, 186, 0, 158, "C09", "T1", "Cancelled", "Value", "Unscheduled avionics maintenance grounding."),
        ("6E-6214", "IndiGo", "Airbus A320neo", "DEL", "New Delhi", "HYD", "Hyderabad", 75, 215, 0, 186, 39, 147, "B09", "T2", "On Time", "Value", None),
        ("AI-542", "Air India", "Airbus A320neo", "DEL", "New Delhi", "HYD", "Hyderabad", 140, 280, 10, 180, 61, 119, "A05", "T3", "On Time", "Full Service", None),
        ("UK-879", "Vistara", "Airbus A320neo", "DEL", "New Delhi", "HYD", "Hyderabad", 230, 370, 0, 164, 54, 110, "A09", "T3", "On Time", "Premium", None),

        # DEL -> CCU (Kolkata) corridor - 4 flights
        ("6E-2045", "IndiGo", "Airbus A320neo", "DEL", "New Delhi", "CCU", "Kolkata", 50, 185, 75, 186, 18, 168, "B03", "T2", "Delayed", "Value", "Low visibility fog advisory and dense eastern corridor traffic."),
        ("AI-401", "Air India", "Airbus A321neo", "DEL", "New Delhi", "CCU", "Kolkata", 120, 255, 0, 180, 64, 116, "A10", "T3", "On Time", "Full Service", None),
        ("UK-707", "Vistara", "Airbus A320neo", "DEL", "New Delhi", "CCU", "Kolkata", 185, 320, 0, 164, 49, 115, "A07", "T3", "On Time", "Premium", None),
        ("IX-1522", "Air India Express", "Boeing 737-800", "DEL", "New Delhi", "CCU", "Kolkata", 260, 395, 0, 186, 77, 109, "B15", "T3", "On Time", "Value", None),

        # DEL -> MAA (Chennai) corridor - 4 flights
        ("AI-439", "Air India", "Airbus A321neo", "DEL", "New Delhi", "MAA", "Chennai", 40, 210, 55, 180, 27, 153, "A03", "T3", "Delayed", "Full Service", "Runway 29R taxiway congestion delaying departure slot."),
        ("6E-2321", "IndiGo", "Airbus A320neo", "DEL", "New Delhi", "MAA", "Chennai", 110, 280, 0, 186, 55, 131, "B07", "T2", "On Time", "Value", None),
        ("UK-835", "Vistara", "Airbus A320neo", "DEL", "New Delhi", "MAA", "Chennai", 175, 345, 0, 164, 44, 120, "A12", "T3", "On Time", "Premium", None),
        ("QP-1410", "Akasa Air", "Boeing 737 MAX 8", "DEL", "New Delhi", "MAA", "Chennai", 280, 450, 0, 189, 88, 101, "C04", "T2", "On Time", "Value", None),

        # DEL -> DXB (Dubai) International corridor - 3 flights
        ("EK-511", "Emirates", "Boeing 777-300ER", "DEL", "New Delhi", "DXB", "Dubai", 65, 290, 45, 354, 34, 320, "I02", "T3", "Delayed", "Premium", "Cross-wind arrival metering affecting Gulf departures."),
        ("AI-995", "Air India", "Boeing 787-8", "DEL", "New Delhi", "DXB", "Dubai", 145, 370, 0, 256, 72, 184, "I05", "T3", "On Time", "Full Service", None),
        ("6E-1461", "IndiGo", "Airbus A321neo", "DEL", "New Delhi", "DXB", "Dubai", 240, 465, 0, 222, 61, 161, "I09", "T3", "On Time", "Value", None),

        # DEL -> SIN (Singapore) International corridor - 3 flights
        ("SQ-403", "Singapore Airlines", "Airbus A350-900", "DEL", "New Delhi", "SIN", "Singapore", 80, 415, 0, 253, 47, 206, "I04", "T3", "On Time", "Premium", None),
        ("AI-380", "Air India", "Boeing 787-8", "DEL", "New Delhi", "SIN", "Singapore", 160, 495, 35, 256, 65, 191, "I07", "T3", "Delayed", "Full Service", "Crew duty rest adjustment after inbound Singapore delay."),
        ("6E-1011", "IndiGo", "Airbus A321neo", "DEL", "New Delhi", "SIN", "Singapore", 300, 635, 0, 222, 84, 138, "I11", "T3", "On Time", "Value", None),

        # DEL -> GOI (Goa) & AMD (Ahmedabad) & COK (Kochi) & LHR (London)
        ("6E-6319", "IndiGo", "Airbus A320neo", "DEL", "New Delhi", "GOI", "Goa", -15, 145, 0, 186, 12, 174, "B02", "T2", "Boarding", "Value", None),
        ("AI-883", "Air India", "Airbus A320neo", "DEL", "New Delhi", "GOI", "Goa", 125, 285, 0, 180, 56, 124, "A14", "T3", "On Time", "Full Service", None),
        ("UK-959", "Vistara", "Airbus A320neo", "DEL", "New Delhi", "AMD", "Ahmedabad", -45, 55, 0, 164, 9, 155, "A01", "T3", "Departed", "Premium", None),
        ("6E-207", "IndiGo", "Airbus A320neo", "DEL", "New Delhi", "AMD", "Ahmedabad", 100, 200, 0, 186, 44, 142, "B10", "T2", "On Time", "Value", None),
        ("BA-142", "British Airways", "Boeing 777-200ER", "DEL", "New Delhi", "LHR", "London", 190, 745, 0, 275, 53, 222, "I01", "T3", "On Time", "Premium", None),
        ("AI-161", "Air India", "Boeing 787-8", "DEL", "New Delhi", "LHR", "London", 290, 845, 0, 256, 71, 185, "I03", "T3", "On Time", "Full Service", None),
        ("6E-2158", "IndiGo", "Airbus A321neo", "DEL", "New Delhi", "COK", "Kochi", 130, 325, 95, 222, 19, 203, "B11", "T2", "Delayed", "Value", "Technical baggage-door sensor reset and re-certification."),
        ("AI-511", "Air India", "Airbus A321neo", "DEL", "New Delhi", "COK", "Kochi", 215, 410, 0, 180, 62, 118, "A15", "T3", "On Time", "Full Service", None),
    ]

    for row in flights_data:
        (
            fnum, airline, aircraft, orig_c, orig_city, dest_c, dest_city,
            dep_off, arr_off, delay, total_seats, avail_seats, booked,
            gate, terminal, status, fare_tier, reason,
        ) = row
        sched_dep = _iso(now, dep_off)
        sched_arr = _iso(now, arr_off)
        est_dep = _iso(now, dep_off + delay)
        est_arr = _iso(now, arr_off + delay)
        cur.execute("""
            INSERT INTO flights (
                flight_number, airline, aircraft, origin_code, origin_city,
                destination_code, destination_city, scheduled_departure,
                scheduled_arrival, estimated_departure, estimated_arrival,
                delay_minutes, total_seats, available_seats, booked_passengers,
                gate, terminal, status, fare_tier, disruption_reason
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            fnum, airline, aircraft, orig_c, orig_city, dest_c, dest_city,
            sched_dep, sched_arr, est_dep, est_arr, delay, total_seats,
            avail_seats, booked, gate, terminal, status, fare_tier, reason,
        ))

    weather_data = [
        ("DEL", "New Delhi", "Partly Cloudy / Haze", 21.5, 11, 5.2, 0.0, 1014, "Advisory", "Moderate haze reducing visual approach margin slightly; CAT-II available.", _iso(now, -5)),
        ("BOM", "Mumbai", "Severe Thunderstorm", 27.0, 32, 1.8, 18.4, 1003, "Severe", "Convective cells & strong crosswinds causing holding stacks and cancellations.", _iso(now, -4)),
        ("BLR", "Bengaluru", "Scattered Showers", 23.2, 14, 7.5, 3.2, 1011, "Advisory", "Light monsoon showers; wet runway braking checks add ~5 min spacing.", _iso(now, -6)),
        ("HYD", "Hyderabad", "Clear Sky", 28.4, 8, 10.0, 0.0, 1015, "Normal", "Optimal VFR/IFR operating conditions.", _iso(now, -5)),
        ("CCU", "Kolkata", "Dense Fog / Low Ceiling", 19.0, 9, 1.4, 0.4, 1013, "Warning", "Low visibility procedures (LVP) active; reduced hourly arrival rate.", _iso(now, -3)),
        ("MAA", "Chennai", "Overcast & Humid", 29.1, 16, 6.8, 1.1, 1009, "Normal", "Minor gusts; standard runway operations maintained.", _iso(now, -7)),
        ("DXB", "Dubai", "Gusty Crosswinds", 26.8, 24, 6.0, 0.0, 1012, "Advisory", "Crosswind arrival metering causing slight departure slot shifts.", _iso(now, -5)),
        ("SIN", "Singapore", "Tropical Showers", 28.5, 12, 8.2, 2.5, 1010, "Normal", "Standard operations with isolated lightning caution.", _iso(now, -8)),
    ]
    cur.executemany("""
        INSERT INTO weather_conditions (
            airport_code, city, condition, temperature_c, wind_knots,
            visibility_km, precipitation_mm, pressure_hpa, alert_level,
            impact_summary, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, weather_data)

    disruptions_data = [
        (
            "DSP-2026-001", "Weather", "Critical",
            "Severe Convective Thunderstorm — Mumbai (BOM) Corridor",
            "Deep convective thunderstorm cells with 32-knot gusts and 1.8 km visibility over BOM approach fixes triggered ground stops and inbound flow restrictions, cancelling AI-805 and delaying outbound Mumbai services.",
            json.dumps(["AI-805", "SG-8169", "UK-945"]),
            "BOM", _iso(now, -45), _iso(now, 120),
            "Re-accommodate AI-805 passengers (180 pax) onto 6E-2101, QP-1124, and AI-887; activate Terminal 3 meal vouchers and coordinate dynamic slot recovery with BOM ATC.",
            "Active",
            json.dumps({"wind_knots": 32, "visibility_km": 1.8, "precipitation_mm": 18.4, "storm_cell": "CB-NorthWest"}),
        ),
        (
            "DSP-2026-002", "Cancellation", "High",
            "Unscheduled Avionics Grounding — Flight SG-8723 (DEL → HYD)",
            "Primary flight management computer fault detected during pre-flight BIT test on Boeing 737-800 aircraft operating SG-8723. Aircraft swapped out of rotation for engineering clearance.",
            json.dumps(["SG-8723"]),
            "DEL", _iso(now, -30), _iso(now, 240),
            "Trigger automated passenger rebooking onto 6E-6214, AI-542, and UK-879. Prioritize connecting passengers and issue instant SMS/email boarding updates.",
            "Active",
            None,
        ),
        (
            "DSP-2026-003", "Technical", "High",
            "Hydraulic Sensor Inspection — Flight 6E-5018 (DEL → BLR)",
            "Routine turnaround diagnostics flagged abnormal pressure variance on hydraulic loop B. Maintenance crew completing pressure test and MEL sign-off; 110 min projected delay.",
            json.dumps(["6E-5018", "6E-2158"]),
            "DEL", _iso(now, -25), _iso(now, 95),
            "Offer voluntary early transfer to AI-506 and UK-819 for time-sensitive passengers; maintain Gate B05 boarding readiness.",
            "Active",
            None,
        ),
        (
            "DSP-2026-004", "Weather", "Medium",
            "Low Visibility Procedures (LVP) — Kolkata (CCU) Sector",
            "Persistent dense fog reduced visibility at Netaji Subhas Chandra Bose International Airport to 1.4 km, capping hourly landings and holding DEL-CCU departure slots.",
            json.dumps(["6E-2045"]),
            "CCU", _iso(now, -60), _iso(now, 150),
            "Maintain CAT-III crew pairing for 6E-2045; proactively re-route urgent travellers onto AI-401 or UK-707 scheduled after projected fog lift.",
            "Monitoring",
            json.dumps({"wind_knots": 9, "visibility_km": 1.4, "precipitation_mm": 0.4, "rvr_meters": 550}),
        ),
        (
            "DSP-2026-005", "Congestion", "Medium",
            "Runway 29R Taxiway Congestion & Slot Metering (DEL)",
            "Peak departure bank overlapping with inbound widebody spacing has increased average taxi-out queue to 28 minutes on Runway 29R, causing ripple delays.",
            json.dumps(["AI-439", "QP-1305", "EK-511"]),
            "DEL", _iso(now, -40), _iso(now, 75),
            "Re-sequence departure slots using Airport Collaborative Decision Making (A-CDM), shift narrowbody departures to Runway 28 where wake-vortex separation permits.",
            "Active",
            None,
        ),
        (
            "DSP-2026-006", "Delay", "Low",
            "Crew Duty Rest Adjustment — Flight AI-380 (DEL → SIN)",
            "Inbound Singapore sector arrived 35 minutes late, shifting mandatory crew rest window by 35 minutes prior to return leg AI-380 departure.",
            json.dumps(["AI-380"]),
            "DEL", _iso(now, -18), _iso(now, 45),
            "Keep passengers informed via Gate I07 display boards; no rebooking required unless downstream connection window falls below 60 minutes.",
            "Monitoring",
            None,
        ),
    ]

    cur.executemany("""
        INSERT INTO disruptions (
            code, type, severity, title, description, affected_flights,
            airport_code, detected_at, estimated_resolution,
            suggested_response, status, weather_metrics
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, disruptions_data)

    agents_data = [
        (
            "flight_monitoring",
            "Flight Monitoring Agent",
            "Real-Time Telemetry & Schedule Watcher",
            "Active", 99, 1482, 42,
            json.dumps([
                "Continuously monitors simulated flight schedules, gate assignments, and turnaround progress.",
                "Detects departure/arrival variance thresholds (>15 min delay, cancellations).",
                "Flags cascading aircraft rotation risks to downstream agents.",
            ]),
            json.dumps(["Schedule Anomaly Detection", "Delay Threshold Alerts", "Gate Conflict Check"]),
            "Flagged 2 cancelled flights (AI-805, SG-8723) and 9 delayed departures across DEL corridors.",
            _iso(now, -2),
        ),
        (
            "weather_analysis",
            "Weather Analysis Agent",
            "Meteorological Risk & Impact Assessor",
            "Active", 97, 936, 68,
            json.dumps([
                "Evaluates METAR/TAF-style wind, visibility, precipitation, and barometric pressure metrics.",
                "Correlates severe weather cells with affected origin/destination corridors.",
                "Predicts clearance windows for low-visibility and convective storm disruptions.",
            ]),
            json.dumps(["Convective Cell Tracking", "LVP Visibility Scoring", "Crosswind Risk Index"]),
            "Issued Severe alert for BOM (32 kt gusts, 1.8 km vis) and Warning for CCU (1.4 km fog).",
            _iso(now, -3),
        ),
        (
            "passenger_management",
            "Passenger Management Agent",
            "Load Factor & Re-Accommodation Analyst",
            "Processing", 98, 1214, 55,
            json.dumps([
                "Quantifies affected passenger volumes on cancelled and heavily delayed flights.",
                "Tracks available seat inventory across alternative flights on identical corridors.",
                "Prioritizes high-impact cohorts and drafts empathetic assistance advisories.",
            ]),
            json.dumps(["Capacity Gap Calculation", "Passenger Impact Ranking", "Advisory Generation"]),
            "Identified 338 passengers requiring re-accommodation from AI-805 (180) and SG-8723 (158).",
            _iso(now, -1),
        ),
        (
            "recommendation",
            "Recommendation Agent",
            "Weighted Multi-Criteria Optimization Engine",
            "Active", 99, 874, 84,
            json.dumps([
                "Runs the 5-factor weighted scoring model across all eligible alternative flights.",
                "Filters out cancelled or zero-capacity aircraft before scoring suitability.",
                "Produces top-3 ranked alternatives with transparent factor-by-factor explanations.",
            ]),
            json.dumps(["Weighted Scoring (5 KPIs)", "Top-3 Ranking", "Explainable AI Rationales"]),
            "Generated ranked alternative options for AI-805, SG-8723, 6E-5018, and 6E-2045.",
            _iso(now, -1),
        ),
        (
            "recovery_coordination",
            "Recovery Coordination Agent",
            "Master Orchestrator & Action Planner",
            "Active", 100, 612, 112,
            json.dumps([
                "Synthesizes telemetry, weather, passenger, and recommendation outputs into one plan.",
                "Sequences recovery actions into Immediate, Short-Term, and Monitoring tiers.",
                "Logs auditable coordination decisions for airport operations controllers.",
            ]),
            json.dumps(["Multi-Agent Synthesis", "A-CDM Recovery Sequencing", "Audit Trail Logging"]),
            "Compiled integrated recovery action plan covering 6 active disruptions and 37 monitored flights.",
            _iso(now, 0),
        ),
    ]

    cur.executemany("""
        INSERT INTO agents (
            agent_key, name, role, status, health_score, tasks_completed,
            avg_latency_ms, responsibilities, capabilities, last_action, last_updated
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, agents_data)

    logs_data = [
        ("flight_monitoring", "ALERT", "Cancellation detected on AI-805 (DEL→BOM) affecting 180 booked passengers.", "AI-805", _iso(now, -44)),
        ("weather_analysis", "ALERT", "BOM weather escalated to SEVERE: 32 kt crosswinds, 1.8 km visibility, 18.4 mm precipitation.", "AI-805", _iso(now, -42)),
        ("flight_monitoring", "ALERT", "Cancellation detected on SG-8723 (DEL→HYD) due to avionics grounding (158 pax).", "SG-8723", _iso(now, -29)),
        ("passenger_management", "WARNING", "Seat deficit check triggered for DEL→BOM (180 pax vs 260 seats available next 4h).", "AI-805", _iso(now, -26)),
        ("recommendation", "SUCCESS", "Top-3 alternatives ranked for AI-805: 6E-2101 (top), UK-945, QP-1124.", "AI-805", _iso(now, -22)),
        ("recommendation", "SUCCESS", "Top-3 alternatives ranked for SG-8723: 6E-6214, AI-542, UK-879.", "SG-8723", _iso(now, -20)),
        ("weather_analysis", "WARNING", "CCU visibility dropped to 1.4 km; LVP monitoring initiated for 6E-2045.", "6E-2045", _iso(now, -16)),
        ("recovery_coordination", "INFO", "Master Recovery Coordination cycle complete: 6 disruptions prioritized, 0 unresolved conflicts.", None, _iso(now, -10)),
        ("flight_monitoring", "INFO", "Runway 29R taxiway metering updated; AI-439 delay held at 55 min.", "AI-439", _iso(now, -6)),
        ("recovery_coordination", "SUCCESS", "Simulated AI passenger advisories queued for affected corridors.", None, _iso(now, -2)),
    ]
    cur.executemany("""
        INSERT INTO agent_logs (agent_key, level, message, related_flight, timestamp)
        VALUES (?, ?, ?, ?, ?)
    """, logs_data)

    # Seed a few sample recommendation history records for Reports & Analytics
    history_samples = [
        ("AI-805", "6E-2101", 91.4, json.dumps({"destination_match": 100, "seat_availability": 94, "departure_time_suitability": 92, "passenger_inconvenience": 74, "expected_delay": 100}), "Exact DEL→BOM match departing 60 min after original schedule with zero expected delay and 46 seats available.", 25, "simulated", _iso(now, -22)),
        ("AI-805", "QP-1124", 84.6, json.dumps({"destination_match": 100, "seat_availability": 98, "departure_time_suitability": 72, "passenger_inconvenience": 70, "expected_delay": 100}), "Exact DEL→BOM match with ample seat capacity (68 seats) and on-time status.", 25, "simulated", _iso(now, -21)),
        ("SG-8723", "6E-6214", 90.8, json.dumps({"destination_match": 100, "seat_availability": 92, "departure_time_suitability": 95, "passenger_inconvenience": 76, "expected_delay": 100}), "Fastest on-time DEL→HYD recovery option departing 60 min after cancelled SG-8723.", 20, "simulated", _iso(now, -20)),
        ("6E-5018", "AI-506", 89.2, json.dumps({"destination_match": 100, "seat_availability": 96, "departure_time_suitability": 90, "passenger_inconvenience": 75, "expected_delay": 100}), "On-time DEL→BLR departure arriving 50 minutes earlier than delayed 6E-5018.", 15, "simulated", _iso(now, -14)),
    ]
    cur.executemany("""
        INSERT INTO recommendations_history (
            source_flight, recommended_flight, suitability_score,
            score_breakdown, explanation, passengers_requested, ai_mode, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, history_samples)

    conn.commit()
    conn.close()


def rows_to_dicts(rows: List[sqlite3.Row]) -> List[Dict]:
    return [dict(r) for r in rows]
