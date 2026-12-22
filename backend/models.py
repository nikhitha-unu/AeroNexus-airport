from typing import Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


VALID_FLIGHT_STATUSES = {"On Time", "Delayed", "Cancelled", "Boarding", "Departed"}
VALID_DISRUPTION_TYPES = {"Weather", "Delay", "Cancellation", "Congestion", "Technical"}
VALID_SEVERITIES = {"Low", "Medium", "High", "Critical"}


class FlightUpdateRequest(BaseModel):
    status: Optional[str] = None
    delay_minutes: Optional[int] = Field(default=None, ge=0, le=1440)
    available_seats: Optional[int] = Field(default=None, ge=0, le=600)
    gate: Optional[str] = Field(default=None, min_length=1, max_length=10)
    disruption_reason: Optional[str] = Field(default=None, max_length=300)

    @field_validator("status")
    @classmethod
    def check_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in VALID_FLIGHT_STATUSES:
            raise ValueError(f"Status must be one of {sorted(VALID_FLIGHT_STATUSES)}")
        return v


class FlightCreateRequest(BaseModel):
    flight_number: str = Field(..., min_length=3, max_length=12)
    airline: str = Field(..., min_length=2, max_length=60)
    aircraft: str = Field(default="Airbus A320neo", min_length=2, max_length=60)
    origin_code: str = Field(..., min_length=3, max_length=3)
    origin_city: str = Field(..., min_length=2, max_length=50)
    destination_code: str = Field(..., min_length=3, max_length=3)
    destination_city: str = Field(..., min_length=2, max_length=50)
    scheduled_departure: str
    scheduled_arrival: str
    total_seats: int = Field(..., ge=10, le=600)
    available_seats: int = Field(..., ge=0, le=600)
    gate: str = Field(default="B01", min_length=1, max_length=10)
    terminal: str = Field(default="T2", min_length=1, max_length=10)
    status: str = Field(default="On Time")
    delay_minutes: int = Field(default=0, ge=0, le=1440)
    fare_tier: str = Field(default="Standard")
    disruption_reason: Optional[str] = None

    @field_validator("flight_number", "origin_code", "destination_code")
    @classmethod
    def uppercase_codes(cls, v: str) -> str:
        return v.strip().upper()

    @field_validator("status")
    @classmethod
    def check_status(cls, v: str) -> str:
        if v not in VALID_FLIGHT_STATUSES:
            raise ValueError(f"Status must be one of {sorted(VALID_FLIGHT_STATUSES)}")
        return v


class WeightsConfig(BaseModel):
    destination_match: float = Field(default=0.30, ge=0, le=1)
    seat_availability: float = Field(default=0.22, ge=0, le=1)
    departure_time_suitability: float = Field(default=0.20, ge=0, le=1)
    passenger_inconvenience: float = Field(default=0.15, ge=0, le=1)
    expected_delay: float = Field(default=0.13, ge=0, le=1)


class RecommendationRequest(BaseModel):
    flight_number: str = Field(..., min_length=3, max_length=12)
    passenger_count: int = Field(default=1, ge=1, le=200)
    preferred_airline: Optional[str] = None
    max_delay_tolerance: int = Field(default=90, ge=0, le=720)
    prioritize_early_arrival: bool = True
    weights: Optional[WeightsConfig] = None

    @field_validator("flight_number")
    @classmethod
    def upper_flight(cls, v: str) -> str:
        return v.strip().upper()


class DisruptionStatusRequest(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_disruption_status(cls, v: str) -> str:
        allowed = {"Active", "Monitoring", "Mitigated", "Resolved"}
        if v not in allowed:
            raise ValueError(f"Status must be one of {sorted(allowed)}")
        return v


class DisruptionCreateRequest(BaseModel):
    type: str
    severity: str
    title: str = Field(..., min_length=5, max_length=120)
    description: str = Field(..., min_length=10, max_length=600)
    affected_flights: List[str] = Field(..., min_length=1)
    airport_code: str = Field(..., min_length=3, max_length=3)
    estimated_resolution_minutes: int = Field(default=90, ge=10, le=1440)
    suggested_response: str = Field(..., min_length=10, max_length=600)

    @field_validator("type")
    @classmethod
    def check_type(cls, v: str) -> str:
        if v not in VALID_DISRUPTION_TYPES:
            raise ValueError(f"Type must be one of {sorted(VALID_DISRUPTION_TYPES)}")
        return v

    @field_validator("severity")
    @classmethod
    def check_severity(cls, v: str) -> str:
        if v not in VALID_SEVERITIES:
            raise ValueError(f"Severity must be one of {sorted(VALID_SEVERITIES)}")
        return v


class PassengerAssistRequest(BaseModel):
    flight_number: str = Field(..., min_length=3, max_length=12)
    passenger_name: Optional[str] = Field(default="Valued Passenger", max_length=80)
    passenger_count: int = Field(default=1, ge=1, le=20)
    special_needs: Optional[str] = Field(default=None, max_length=200)

    @field_validator("flight_number")
    @classmethod
    def upper_flight(cls, v: str) -> str:
        return v.strip().upper()


class AgentRunRequest(BaseModel):
    focus_flight: Optional[str] = None
    agent_key: Optional[str] = None
