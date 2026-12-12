"""Protected Event CRUD and search API routes."""

from datetime import datetime
from decimal import Decimal
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user, require_admin
from app.models.user import User
from app.schemas.event import EventCreate, EventResponse, EventUpdate
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.get(
    "/search",
    response_model=list[EventResponse],
    summary="Search events by name, venue, category, date range, or price range",
)
def search_events(
    q: str | None = Query(default=None, description="Keyword across name, venue, code, or category"),
    name: str | None = Query(default=None, description="Partial event name match"),
    venue: str | None = Query(default=None, description="Partial venue match"),
    category: str | None = Query(default=None, description="Exact category match (case-insensitive)"),
    start_date: datetime | None = Query(default=None, description="Filter events on/after ISO timestamp"),
    end_date: datetime | None = Query(default=None, description="Filter events on/before ISO timestamp"),
    min_price: Decimal | None = Query(default=None, ge=0, description="Minimum ticket price"),
    max_price: Decimal | None = Query(default=None, ge=0, description="Maximum ticket price"),
    include_past: bool = Query(default=False, description="Include events that have already started"),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EventResponse]:
    """Search events matching the supplied query filters."""
    events = EventService.search_events(
        db,
        q=q,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
    )
    return [EventResponse.model_validate(event) for event in events]


@router.get(
    "",
    response_model=list[EventResponse],
    summary="List all upcoming events",
)
def list_events(
    include_past: bool = Query(default=False, description="Include events that have already started"),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EventResponse]:
    """Return all upcoming events sorted chronologically."""
    events = EventService.list_events(db, include_past=include_past)
    return [EventResponse.model_validate(event) for event in events]


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new event (Admin only)",
)
def create_event(
    payload: EventCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Create a new event with a unique event code."""
    event = EventService.create_event(db, payload)
    return EventResponse.model_validate(event)


@router.get(
    "/{event_id}",
    response_model=EventResponse,
    summary="Get event details by ID",
)
def get_event(
    event_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Return a single event by ID."""
    event = EventService.get_event_or_404(db, event_id)
    return EventResponse.model_validate(event)


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    summary="Update an event's details (Admin only)",
)
def update_event(
    event_id: int,
    payload: EventUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Update an existing event's fields."""
    event = EventService.update_event(db, event_id, payload)
    return EventResponse.model_validate(event)


@router.delete(
    "/{event_id}",
    summary="Delete an event (Admin only)",
)
def delete_event(
    event_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete an existing event."""
    EventService.delete_event(db, event_id)
    return {"message": "Event deleted successfully."}
