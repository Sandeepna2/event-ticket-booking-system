"""Event management and search business logic."""

from datetime import datetime, timezone
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.core.datetime_utils import ensure_utc
from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate


class EventService:
    """Service encapsulating event CRUD, uniqueness rules, and filtering."""

    @staticmethod
    def _ensure_unique_event_code(
        db: Session,
        event_code: str,
        exclude_event_id: int | None = None,
    ) -> None:
        """Raise 409 Conflict if another event already uses the given event code."""
        stmt = select(Event).where(func.lower(Event.event_code) == event_code.strip().lower())
        if exclude_event_id is not None:
            stmt = stmt.where(Event.id != exclude_event_id)

        existing = db.scalar(stmt)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"An event with event code '{event_code}' already exists.",
            )

    @staticmethod
    def get_event_or_404(db: Session, event_id: int) -> Event:
        """Fetch an event by ID or raise 404 Not Found."""
        event = db.scalar(select(Event).where(Event.id == event_id))
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Event with ID {event_id} was not found.",
            )
        return event

    @classmethod
    def create_event(cls, db: Session, payload: EventCreate) -> Event:
        """Create a new event after verifying event_code uniqueness."""
        cls._ensure_unique_event_code(db, payload.event_code)

        event = Event(
            event_code=payload.event_code,
            name=payload.name,
            venue=payload.venue,
            category=payload.category.lower(),
            event_datetime=payload.event_datetime,
            ticket_price=payload.ticket_price,
            seats_available=payload.seats_available,
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event

    @staticmethod
    def list_events(db: Session, include_past: bool = False) -> list[Event]:
        """Return events ordered chronologically, defaulting to upcoming events only."""
        stmt: Select[tuple[Event]] = select(Event)
        if not include_past:
            stmt = stmt.where(Event.event_datetime >= datetime.now(timezone.utc))
        stmt = stmt.order_by(Event.event_datetime.asc(), Event.id.asc())
        return list(db.scalars(stmt).all())

    @staticmethod
    def search_events(
        db: Session,
        *,
        q: str | None = None,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        include_past: bool = False,
    ) -> list[Event]:
        """Search events using any combination of text, category, date, and price filters."""
        stmt: Select[tuple[Event]] = select(Event)

        if not include_past and start_date is None:
            stmt = stmt.where(Event.event_datetime >= datetime.now(timezone.utc))

        if q:
            pattern = f"%{q.strip()}%"
            stmt = stmt.where(
                or_(
                    Event.name.ilike(pattern),
                    Event.venue.ilike(pattern),
                    Event.event_code.ilike(pattern),
                    Event.category.ilike(pattern),
                )
            )
        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
        if category:
            stmt = stmt.where(func.lower(Event.category) == category.strip().lower())
        if start_date is not None:
            stmt = stmt.where(Event.event_datetime >= ensure_utc(start_date))
        if end_date is not None:
            stmt = stmt.where(Event.event_datetime <= ensure_utc(end_date))
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)

        stmt = stmt.order_by(Event.event_datetime.asc(), Event.id.asc())
        return list(db.scalars(stmt).all())

    @classmethod
    def update_event(cls, db: Session, event_id: int, payload: EventUpdate) -> Event:
        """Update an existing event while enforcing unique event_code constraint."""
        event = cls.get_event_or_404(db, event_id)
        updates = payload.model_dump(exclude_unset=True)

        if "event_code" in updates and updates["event_code"] is not None:
            cls._ensure_unique_event_code(db, updates["event_code"], exclude_event_id=event.id)

        if "category" in updates and updates["category"] is not None:
            updates["category"] = updates["category"].lower()

        for field, value in updates.items():
            setattr(event, field, value)

        db.commit()
        db.refresh(event)
        return event

    @classmethod
    def delete_event(cls, db: Session, event_id: int) -> None:
        """Delete an event by ID or raise 404 if it does not exist."""
        event = cls.get_event_or_404(db, event_id)
        db.delete(event)
        db.commit()
