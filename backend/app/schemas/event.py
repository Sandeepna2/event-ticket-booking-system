"""Pydantic schemas for event creation, update, search, and responses."""

from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.datetime_utils import ensure_utc


def _strip_non_empty(value: str, field_label: str) -> str:
    """Trim whitespace and reject blank strings."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_label} cannot be blank.")
    return cleaned


class EventCreate(BaseModel):
    """Payload for creating a new event."""

    event_code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=150)
    venue: str = Field(..., min_length=1, max_length=150)
    category: str = Field(..., min_length=1, max_length=50)
    event_datetime: datetime
    ticket_price: Decimal = Field(..., ge=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(..., ge=0)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def validate_non_blank(cls, value: str, info) -> str:
        """Ensure required text fields are not solely whitespace."""
        return _strip_non_empty(value, info.field_name)

    @field_validator("event_datetime")
    @classmethod
    def normalize_datetime(cls, value: datetime) -> datetime:
        """Ensure event_datetime is timezone-aware in UTC."""
        return ensure_utc(value)


class EventUpdate(BaseModel):
    """Payload for updating an existing event's details."""

    event_code: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=150)
    venue: str | None = Field(default=None, min_length=1, max_length=150)
    category: str | None = Field(default=None, min_length=1, max_length=50)
    event_datetime: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    seats_available: int | None = Field(default=None, ge=0)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def validate_non_blank_optional(cls, value: str | None, info) -> str | None:
        """Ensure provided optional text fields are not solely whitespace."""
        if value is None:
            return None
        return _strip_non_empty(value, info.field_name)

    @field_validator("event_datetime")
    @classmethod
    def normalize_datetime_optional(cls, value: datetime | None) -> datetime | None:
        """Normalize provided event_datetime to UTC."""
        if value is None:
            return None
        return ensure_utc(value)


class EventResponse(BaseModel):
    """Public event representation returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float
    seats_available: int
    created_at: datetime
    updated_at: datetime
