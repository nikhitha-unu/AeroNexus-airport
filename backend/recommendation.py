from datetime import datetime
from typing import Dict, List, Optional, Tuple


DEFAULT_WEIGHTS: Dict[str, float] = {
    "destination_match": 0.30,
    "seat_availability": 0.22,
    "departure_time_suitability": 0.20,
    "passenger_inconvenience": 0.15,
    "expected_delay": 0.13,
}


def _parse_iso(ts: str) -> datetime:
    return datetime.strptime(ts[:16], "%Y-%m-%dT%H:%M")


def normalize_weights(raw: Optional[Dict[str, float]] = None) -> Dict[str, float]:
    w = dict(DEFAULT_WEIGHTS)
    if raw:
        for k in w:
            if k in raw and raw[k] is not None and raw[k] >= 0:
                w[k] = float(raw[k])
    total = sum(w.values())
    if total <= 0:
        return dict(DEFAULT_WEIGHTS)
    return {k: round(v / total, 4) for k, v in w.items()}


def _score_destination(source: Dict, candidate: Dict) -> Tuple[float, str]:
    same_dest = source["destination_code"] == candidate["destination_code"]
    same_orig = source["origin_code"] == candidate["origin_code"]
    if same_orig and same_dest:
        return 100.0, f"Exact corridor match ({candidate['origin_code']} → {candidate['destination_code']})."
    if same_dest:
        return 72.0, f"Same arrival airport ({candidate['destination_code']}) from alternate hub {candidate['origin_code']}."
    return 20.0, f"Different destination ({candidate['destination_code']} vs {source['destination_code']})."


def _score_seats(candidate: Dict, passenger_count: int) -> Tuple[float, str]:
    avail = int(candidate["available_seats"])
    if avail < passenger_count:
        ratio = avail / max(passenger_count, 1)
        score = round(max(10.0, ratio * 55.0), 1)
        return score, f"Only {avail} seat(s) left; partial split required for {passenger_count} passenger(s)."

    surplus = avail - passenger_count
    if surplus >= 40:
        score = 100.0
    elif surplus >= 20:
        score = 92.0 + (surplus - 20) * 0.4
    elif surplus >= 8:
        score = 82.0 + (surplus - 8) * 0.83
    else:
        score = 68.0 + surplus * 1.75
    return round(min(100.0, score), 1), f"{avail} seats available (comfortably fits {passenger_count} passenger(s))."


def _score_departure_time(source: Dict, candidate: Dict, prioritize_early: bool) -> Tuple[float, str]:
    src_dep = _parse_iso(source["scheduled_departure"])
    cand_dep = _parse_iso(candidate["estimated_departure"])
    diff_min = int((cand_dep - src_dep).total_seconds() / 60)

    if diff_min < -30:
        score = max(15.0, 55.0 - abs(diff_min + 30) * 0.4)
        note = f"Departs {abs(diff_min)} min earlier than original schedule — tight transfer risk."
    elif -30 <= diff_min < 15:
        score = 84.0
        note = f"Departs nearly simultaneously ({diff_min:+d} min vs original)."
    elif 15 <= diff_min <= 120:
        score = 100.0 - (diff_min - 15) * 0.08
        note = f"Ideal rebooking window: departs {diff_min} min after original schedule."
    elif 120 < diff_min <= 240:
        penalty = 0.16 if prioritize_early else 0.10
        score = 91.6 - (diff_min - 120) * penalty
        note = f"Departs {round(diff_min / 60, 1)} hrs after original schedule."
    elif 240 < diff_min <= 480:
        score = 72.0 - (diff_min - 240) * 0.14
        note = f"Extended wait: departs {round(diff_min / 60, 1)} hrs later."
    else:
        score = max(15.0, 38.0 - (diff_min - 480) * 0.05)
        note = f"Long layover: departs {round(diff_min / 60, 1)} hrs after original flight."

    return round(max(10.0, min(100.0, score)), 1), note


def _score_inconvenience(
    source: Dict,
    candidate: Dict,
    preferred_airline: Optional[str],
) -> Tuple[float, str]:
    score = 62.0
    notes = []

    if candidate["airline"].lower() == source["airline"].lower():
        score += 18.0
        notes.append("same airline (seamless baggage/PNR)")
    elif preferred_airline and candidate["airline"].lower() == preferred_airline.lower():
        score += 16.0
        notes.append(f"matches preferred airline ({preferred_airline})")

    if candidate["terminal"] == source["terminal"]:
        score += 12.0
        notes.append(f"same terminal ({candidate['terminal']})")
    else:
        score -= 4.0
        notes.append(f"terminal transfer ({source['terminal']} → {candidate['terminal']})")

    if candidate["fare_tier"] == source["fare_tier"]:
        score += 8.0
        notes.append("matching cabin tier")

    if candidate["status"] == "On Time":
        score += 6.0
    elif candidate["status"] == "Boarding":
        score -= 10.0
        notes.append("already boarding — brisk gate transfer")
    elif candidate["status"] == "Delayed":
        score -= 8.0
        notes.append("subject to minor delay")

    score = max(15.0, min(100.0, score))
    summary = "Low inconvenience: " if score >= 80 else "Moderate inconvenience: " if score >= 60 else "Higher inconvenience: "
    return round(score, 1), summary + (", ".join(notes) if notes else "standard rebooking transition") + "."


def _score_delay(candidate: Dict, max_delay_tolerance: int) -> Tuple[float, str]:
    delay = int(candidate["delay_minutes"])
    if delay == 0:
        return 100.0, "Operating on time (0 min expected delay)."
    if delay <= max_delay_tolerance:
        score = max(35.0, 100.0 - delay * 0.9)
        return round(score, 1), f"Minor expected delay of {delay} min (within {max_delay_tolerance} min tolerance)."
    score = max(5.0, 35.0 - (delay - max_delay_tolerance) * 0.45)
    return round(score, 1), f"Expected delay of {delay} min exceeds {max_delay_tolerance} min tolerance."


def compute_recommendations(
    source: Dict,
    all_flights: List[Dict],
    passenger_count: int = 1,
    preferred_airline: Optional[str] = None,
    max_delay_tolerance: int = 90,
    prioritize_early_arrival: bool = True,
    weights: Optional[Dict[str, float]] = None,
    top_n: int = 3,
) -> Dict:
    active_weights = normalize_weights(weights)
    scored: List[Dict] = []
    excluded = {"cancelled": 0, "departed": 0, "no_seats": 0, "different_route": 0}

    src_dep = _parse_iso(source["scheduled_departure"])
    src_arr = _parse_iso(source["estimated_arrival"])

    for cand in all_flights:
        if cand["flight_number"] == source["flight_number"]:
            continue
        if cand["status"] == "Cancelled":
            excluded["cancelled"] += 1
            continue
        if cand["status"] == "Departed":
            excluded["departed"] += 1
            continue
        if cand["available_seats"] <= 0:
            excluded["no_seats"] += 1
            continue
        if cand["destination_code"] != source["destination_code"]:
            excluded["different_route"] += 1
            continue

        s_dest, r_dest = _score_destination(source, cand)
        s_seat, r_seat = _score_seats(cand, passenger_count)
        s_time, r_time = _score_departure_time(source, cand, prioritize_early_arrival)
        s_inconv, r_inconv = _score_inconvenience(source, cand, preferred_airline)
        s_delay, r_delay = _score_delay(cand, max_delay_tolerance)

        total = (
            s_dest * active_weights["destination_match"]
            + s_seat * active_weights["seat_availability"]
            + s_time * active_weights["departure_time_suitability"]
            + s_inconv * active_weights["passenger_inconvenience"]
            + s_delay * active_weights["expected_delay"]
        )
        total = round(total, 1)

        cand_dep = _parse_iso(cand["estimated_departure"])
        cand_arr = _parse_iso(cand["estimated_arrival"])
        dep_gap_min = int((cand_dep - src_dep).total_seconds() / 60)
        arr_diff_min = int((cand_arr - src_arr).total_seconds() / 60)

        if total >= 88:
            tier = "Optimal Match"
        elif total >= 76:
            tier = "Strong Alternative"
        else:
            tier = "Viable Fallback"

        # Generate clear explainability rationale
        reasons = [r_dest, r_time, r_seat, r_delay, r_inconv]
        explanation = (
            f"Ranked as a {tier} ({total}/100) for passengers affected on {source['flight_number']}. "
            f"{cand['airline']} {cand['flight_number']} departs {cand['estimated_departure'].replace('T', ' ')} "
            f"({dep_gap_min:+d} min vs original) from Terminal {cand['terminal']}, Gate {cand['gate']}, "
            f"with {cand['available_seats']} seats open and {cand['delay_minutes']} min expected delay."
        )

        scored.append({
            "flight_number": cand["flight_number"],
            "airline": cand["airline"],
            "aircraft": cand["aircraft"],
            "origin_code": cand["origin_code"],
            "origin_city": cand["origin_city"],
            "destination_code": cand["destination_code"],
            "destination_city": cand["destination_city"],
            "scheduled_departure": cand["scheduled_departure"],
            "scheduled_arrival": cand["scheduled_arrival"],
            "estimated_departure": cand["estimated_departure"],
            "estimated_arrival": cand["estimated_arrival"],
            "delay_minutes": cand["delay_minutes"],
            "available_seats": cand["available_seats"],
            "total_seats": cand["total_seats"],
            "gate": cand["gate"],
            "terminal": cand["terminal"],
            "status": cand["status"],
            "fare_tier": cand["fare_tier"],
            "departure_gap_minutes": dep_gap_min,
            "arrival_diff_vs_disrupted_minutes": arr_diff_min,
            "suitability_score": total,
            "match_tier": tier,
            "score_breakdown": {
                "destination_match": round(s_dest, 1),
                "seat_availability": round(s_seat, 1),
                "departure_time_suitability": round(s_time, 1),
                "passenger_inconvenience": round(s_inconv, 1),
                "expected_delay": round(s_delay, 1),
            },
            "weighted_contributions": {
                "destination_match": round(s_dest * active_weights["destination_match"], 2),
                "seat_availability": round(s_seat * active_weights["seat_availability"], 2),
                "departure_time_suitability": round(s_time * active_weights["departure_time_suitability"], 2),
                "passenger_inconvenience": round(s_inconv * active_weights["passenger_inconvenience"], 2),
                "expected_delay": round(s_delay * active_weights["expected_delay"], 2),
            },
            "criteria_notes": {
                "destination_match": r_dest,
                "seat_availability": r_seat,
                "departure_time_suitability": r_time,
                "passenger_inconvenience": r_inconv,
                "expected_delay": r_delay,
            },
            "explanation": explanation,
            "highlights": reasons[:3],
            "can_fit_all_passengers": cand["available_seats"] >= passenger_count,
        })

    scored.sort(key=lambda x: (-x["suitability_score"], x["delay_minutes"], abs(x["departure_gap_minutes"])))
    top_results = scored[:top_n]
    for idx, item in enumerate(top_results, start=1):
        item["rank"] = idx

    return {
        "source_flight": source,
        "passenger_count": passenger_count,
        "weights_used": active_weights,
        "total_candidates_evaluated": len(scored),
        "excluded_summary": excluded,
        "recommendations": top_results,
        "all_ranked_count": len(scored),
    }
