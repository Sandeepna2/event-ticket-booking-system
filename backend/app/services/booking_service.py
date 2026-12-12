"""Ticket booking, seat inventory, and cancellation business logic."""

from datetime import datetime, timezone
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.datetime_utils import ensure_utc
from app.models.booking import Booking, BookingStatus
from app.models.event import Event


class BookingService:
    """Service enforcing atomic seat updates and booking business rules."""

    @staticmethod
    def _get_booking_with_event(db: Session, booking_id: int) -> Booking:
        """Reload a persisted booking eagerly joined with its event."""
        booking = db.scalar(
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.id == booking_id)
        )
        assert booking is not None
        return booking

    @staticmethod
    def _get_locked_event(db: Session, event_id: int) -> Event:
        """Fetch an event with a PostgreSQL row-level lock or raise 404."""
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Event with ID {event_id} was not found.",
            )
        return event

    @classmethod
    def book_tickets(
        cls,
        db: Session,
        *,
        user_id: int,
        event_id: int,
        tickets: int,
    ) -> Booking:
        """Book tickets for an upcoming event atomically using row locking."""
        event = cls._get_locked_event(db, event_id)

        if ensure_utc(event.event_datetime) <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot book tickets for a past event or an event that has already started.",
            )

        if tickets > event.seats_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Not enough seats available. Only {event.seats_available} remaining.",
            )

        total_price = (Decimal(event.ticket_price) * Decimal(tickets)).quantize(Decimal("0.01"))
        event.seats_available -= tickets

        booking = Booking(
            user_id=user_id,
            event_id=event.id,
            tickets=tickets,
            total_price=total_price,
            booked_at=datetime.now(timezone.utc),
            status=BookingStatus.CONFIRMED.value,
        )
        db.add(booking)
        db.commit()

        return cls._get_booking_with_event(db, booking.id)

    @classmethod
    def add_seats(cls, db: Session, *, event_id: int, seats: int) -> Event:
        """Increase available seat capacity for an event."""
        event = cls._get_locked_event(db, event_id)
        event.seats_available += seats
        db.commit()
        db.refresh(event)
        return event

    @staticmethod
    def get_user_bookings(db: Session, user_id: int) -> list[Booking]:
        """Return all bookings belonging to the given user, newest first."""
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(db.scalars(stmt).all())

    @classmethod
    def cancel_booking(cls, db: Session, *, user_id: int, booking_id: int) -> Booking:
        """Cancel a confirmed booking before the event starts and restore seats."""
        booking = db.scalar(
            select(Booking).where(Booking.id == booking_id).with_for_update()
        )
        if booking is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Booking with ID {booking_id} was not found.",
            )

        if booking.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are only permitted to cancel your own bookings.",
            )

        if booking.status == BookingStatus.CANCELLED.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This booking is already cancelled.",
            )

        event = cls._get_locked_event(db, booking.event_id)
        if ensure_utc(event.event_datetime) <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel a booking after the event has started.",
            )

        booking.status = BookingStatus.CANCELLED.value
        event.seats_available += booking.tickets
        db.commit()

        return cls._get_booking_with_event(db, booking.id)
