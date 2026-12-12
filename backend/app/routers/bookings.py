"""Booking and seat management API routes."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user, require_admin
from app.models.user import User
from app.schemas.booking import AddSeatsRequest, BookingResponse, BookTicketsRequest
from app.schemas.event import EventResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api", tags=["Bookings"])


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Book tickets for an upcoming event",
)
def book_tickets(
    event_id: int,
    payload: BookTicketsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    """Book one or more tickets for the specified event."""
    booking = BookingService.book_tickets(
        db,
        user_id=current_user.id,
        event_id=event_id,
        tickets=payload.tickets,
    )
    return BookingResponse.model_validate(booking)


@router.post(
    "/events/{event_id}/add-seats",
    response_model=EventResponse,
    summary="Add seats to an event (Admin only)",
)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Increase available seat count for the specified event."""
    event = BookingService.add_seats(db, event_id=event_id, seats=payload.seats)
    return EventResponse.model_validate(event)


@router.get(
    "/bookings/me",
    response_model=list[BookingResponse],
    summary="List the logged-in user's bookings",
)
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingResponse]:
    """Return all bookings made by the authenticated user."""
    bookings = BookingService.get_user_bookings(db, user_id=current_user.id)
    return [BookingResponse.model_validate(booking) for booking in bookings]


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
    summary="Cancel a confirmed booking owned by the logged-in user",
)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    """Cancel a booking before the event starts and restore its tickets."""
    booking = BookingService.cancel_booking(
        db,
        user_id=current_user.id,
        booking_id=booking_id,
    )
    return BookingResponse.model_validate(booking)
