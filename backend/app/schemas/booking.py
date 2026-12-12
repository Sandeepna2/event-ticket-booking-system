"""Pydantic schemas for ticket booking, seat additions, and booking views."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, StrictInt


class BookTicketsRequest(BaseModel):
    """Payload to book one or more whole tickets for an event."""

    tickets: StrictInt = Field(..., ge=1, description="Whole number of tickets (>= 1)")


class AddSeatsRequest(BaseModel):
    """Payload for an admin to add available seats to an event."""

    seats: StrictInt = Field(..., ge=1, description="Whole number of seats to add (>= 1)")


class BookingEventSummary(BaseModel):
    """Compact event details embedded in booking responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float


class BookingResponse(BaseModel):
    """Booking record returned to the owning user."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
    event: BookingEventSummary
