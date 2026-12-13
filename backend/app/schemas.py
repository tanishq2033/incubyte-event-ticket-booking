import re
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _parse_datetime(value: str) -> datetime:
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (TypeError, ValueError) as error:
        raise ValueError("Date/time must be a valid ISO-8601 value") from error
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


class Credentials(BaseModel):
    email: str
    password: str = Field(min_length=8)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise ValueError("A valid email address is required")
        return email


EVENT_COLUMNS = {"date_time": "starts_at", "seats_available": "available_seats"}


class EventFields(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)

    @model_validator(mode="before")
    @classmethod
    def accept_legacy_names(cls, data):
        if isinstance(data, dict):
            data = data.copy()
            for new, old in EVENT_COLUMNS.items():
                if old in data and new not in data:
                    data[new] = data.pop(old)
        return data


class EventInput(EventFields):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=160)
    venue: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=80)
    date_time: str
    ticket_price: float = Field(ge=0, allow_inf_nan=False)
    seats_available: int = Field(ge=0)

    @field_validator("date_time")
    @classmethod
    def validate_starts_at(cls, value: str) -> str:
        return _parse_datetime(value).isoformat()


class EventUpdate(EventFields):
    event_code: Optional[str] = Field(default=None, min_length=1, max_length=50)
    name: Optional[str] = Field(default=None, min_length=1, max_length=160)
    venue: Optional[str] = Field(default=None, min_length=1, max_length=160)
    category: Optional[str] = Field(default=None, min_length=1, max_length=80)
    date_time: Optional[str] = None
    ticket_price: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)
    seats_available: Optional[int] = Field(default=None, ge=0)

    @field_validator("date_time")
    @classmethod
    def validate_starts_at(cls, value: Optional[str]) -> Optional[str]:
        return _parse_datetime(value).isoformat() if value is not None else None


class BookingInput(BaseModel):
    tickets: int = Field(ge=1, strict=True)


class SeatInput(BaseModel):
    seats: int = Field(ge=1, strict=True)
