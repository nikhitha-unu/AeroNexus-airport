from datetime import datetime
from typing import Dict, List, Optional
import json
import os
import httpx


def _get_configured_provider() -> Dict[str, Optional[str]]:
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    if gemini_key:
        return {"provider": "gemini", "model": os.getenv("GEMINI_MODEL", "gemini-2.0-flash"), "configured": True}
    if openai_key:
        return {"provider": "openai", "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"), "configured": True}
    return {"provider": "simulated", "model": "AeroNexus Template NLG v1.0", "configured": False}


def get_ai_status() -> Dict:
    info = _get_configured_provider()
    return {
        "configured": info["configured"],
        "provider": info["provider"],
        "model": info["model"],
        "mode": "live" if info["configured"] else "simulated",
        "note": (
            f"Live Generative AI enabled via {info['provider'].upper()} ({info['model']})."
            if info["configured"]
            else "No external API key configured (optional). Running AeroNexus built-in simulated Generative AI assistant for offline academic demonstration."
        ),
    }


async def _call_gemini(prompt: str) -> Optional[str]:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    if not key:
        return None
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
    payload = {"contents": [{"parts": [{"text": prompt}]}]}
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception:
        return None
    return None


async def _call_openai(prompt: str) -> Optional[str]:
    key = os.getenv("OPENAI_API_KEY", "").strip()
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    if not key:
        return None
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "You are AeroNexus AI, a calm, professional airport operations and passenger assistance specialist."},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.4,
        "max_tokens": 360,
    }
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None
    return None


def _build_simulated_passenger_message(
    flight: Dict,
    disruptions: List[Dict],
    recommendations: List[Dict],
    passenger_name: str,
    passenger_count: int,
    special_needs: Optional[str],
) -> str:
    status = flight["status"]
    fnum = flight["flight_number"]
    route = f"{flight['origin_city']} ({flight['origin_code']}) to {flight['destination_city']} ({flight['destination_code']})"
    greeting = f"Dear {passenger_name or 'Valued Passenger'},"

    if status == "On Time" and not disruptions:
        return (
            f"{greeting}\n\n"
            f"Good news — your {flight['airline']} flight {fnum} from {route} is currently scheduled ON TIME "
            f"for departure at {flight['scheduled_departure'].replace('T', ' ')} from Terminal {flight['terminal']}, Gate {flight['gate']}.\n\n"
            f"No active disruptions are impacting this corridor. We recommend arriving at the gate 40 minutes prior to departure."
            + (f"\n\nSpecial Assistance Note: Your request ({special_needs}) has been noted for Gate {flight['gate']} staff." if special_needs else "")
        )

    reason_text = flight.get("disruption_reason") or (
        disruptions[0]["description"] if disruptions else "operational schedule adjustments"
    )

    if status == "Cancelled":
        intro = (
            f"We sincerely apologize for the inconvenience. Your {flight['airline']} flight {fnum} from {route} "
            f"has been CANCELLED due to {reason_text.rstrip('.')}. Our multi-agent recovery system has already "
            f"prioritized alternative seats for your party of {passenger_count}."
        )
    elif status == "Delayed":
        intro = (
            f"Please be advised that your {flight['airline']} flight {fnum} from {route} is currently DELAYED "
            f"by approximately {flight['delay_minutes']} minutes (revised departure: {flight['estimated_departure'].replace('T', ' ')}, "
            f"Terminal {flight['terminal']}, Gate {flight['gate']}) due to {reason_text.rstrip('.')}."
        )
    else:
        intro = (
            f"Your {flight['airline']} flight {fnum} from {route} is currently listed as {status.upper()}. "
            f"There is an advisory affecting this corridor: {reason_text.rstrip('.')}."
        )

    rec_lines = ""
    if recommendations:
        top = recommendations[0]
        rec_lines = (
            f"\n\nRecommended Best Alternative:\n"
            f"• {top['airline']} {top['flight_number']} (AI Match Score: {top['suitability_score']}/100)\n"
            f"  Departs {top['estimated_departure'].replace('T', ' ')} from Terminal {top['terminal']}, Gate {top['gate']} "
            f"({top['available_seats']} seats open, {top['delay_minutes']} min expected delay)."
        )
        if len(recommendations) > 1:
            second = recommendations[1]
            rec_lines += (
                f"\n• Backup Option: {second['airline']} {second['flight_number']} "
                f"(Score: {second['suitability_score']}/100) departing {second['estimated_departure'].replace('T', ' ')}."
            )

    care_line = (
        "\n\nPassenger Care & Next Steps:\n"
        "• Complimentary rebooking is available at the AeroNexus self-service desk or airline transfer counter.\n"
        "• Refreshment vouchers apply automatically for delays exceeding 60 minutes or cancellations."
    )
    if special_needs:
        care_line += f"\n• Priority Assistance Logged: \"{special_needs}\" — our ground team will coordinate escort and seating continuity."

    signoff = "\n\nWarm regards,\nAeroNexus AI Passenger Assistance Center (Simulated Advisory)"
    return f"{greeting}\n\n{intro}{rec_lines}{care_line}{signoff}"


async def generate_passenger_message(
    flight: Dict,
    disruptions: List[Dict],
    recommendations: List[Dict],
    passenger_name: str = "Valued Passenger",
    passenger_count: int = 1,
    special_needs: Optional[str] = None,
) -> Dict:
    provider_info = _get_configured_provider()
    rec_summary = [
        f"{r['flight_number']} ({r['airline']}, score {r['suitability_score']}/100, dep {r['estimated_departure']}, seats {r['available_seats']}, delay {r['delay_minutes']}m)"
        for r in recommendations[:3]
    ]
    prompt = (
        f"Write a concise, empathetic, actionable airport passenger assistance message (max 180 words).\n"
        f"Passenger: {passenger_name}, Party size: {passenger_count}, Special needs: {special_needs or 'None'}.\n"
        f"Flight: {flight['airline']} {flight['flight_number']} ({flight['origin_code']}→{flight['destination_code']}), "
        f"Status: {flight['status']}, Delay: {flight['delay_minutes']} min, Gate: {flight['terminal']}/{flight['gate']}.\n"
        f"Reason: {flight.get('disruption_reason') or 'None'}.\n"
        f"Active disruptions: {json.dumps([d['title'] for d in disruptions])}.\n"
        f"Top alternative flights: {json.dumps(rec_summary)}.\n"
        f"Do NOT fabricate live guarantees; mention this is an AI advisory."
    )

    ai_text = None
    mode = "simulated"
    if provider_info["provider"] == "gemini":
        ai_text = await _call_gemini(prompt)
        if ai_text:
            mode = "live_gemini"
    elif provider_info["provider"] == "openai":
        ai_text = await _call_openai(prompt)
        if ai_text:
            mode = "live_openai"

    if not ai_text:
        ai_text = _build_simulated_passenger_message(
            flight, disruptions, recommendations, passenger_name, passenger_count, special_needs
        )
        mode = "simulated"

    return {
        "message": ai_text,
        "mode": mode,
        "provider": provider_info["provider"] if mode != "simulated" else "simulated",
        "generated_at": datetime.now().strftime("%Y-%m-%dT%H:%M:%S"),
    }


async def generate_recovery_brief(summary_stats: Dict, top_disruptions: List[Dict]) -> Dict:
    provider_info = _get_configured_provider()
    prompt = (
        f"Write a crisp 4-sentence executive airport operations brief for AeroNexus.\n"
        f"Stats: {json.dumps(summary_stats)}\n"
        f"Top disruptions: {json.dumps([d['title'] for d in top_disruptions[:3]])}\n"
        f"Include recommended priority actions."
    )
    ai_text = None
    mode = "simulated"
    if provider_info["provider"] == "gemini":
        ai_text = await _call_gemini(prompt)
        if ai_text:
            mode = "live_gemini"
    elif provider_info["provider"] == "openai":
        ai_text = await _call_openai(prompt)
        if ai_text:
            mode = "live_openai"

    if not ai_text:
        ai_text = (
            f"AeroNexus Operations Snapshot: Monitoring {summary_stats.get('total_flights', 0)} simulated flights with "
            f"{summary_stats.get('on_time_flights', 0)} on time, {summary_stats.get('delayed_flights', 0)} delayed, and "
            f"{summary_stats.get('cancelled_flights', 0)} cancelled. "
            f"Primary focus remains on {summary_stats.get('active_disruptions', 0)} active disruption(s), led by severe "
            f"weather impacts on the Mumbai (BOM) corridor and avionics grounding on SG-8723. "
            f"The Recommendation Agent confirms sufficient seat capacity across alternate DEL→BOM and DEL→HYD flights "
            f"within a 4-hour recovery window. Ground teams should prioritize Terminal 3 rebooking desks and maintain LVP readiness for Kolkata departures."
        )

    return {
        "brief": ai_text,
        "mode": mode,
        "generated_at": datetime.now().strftime("%Y-%m-%dT%H:%M:%S"),
    }
