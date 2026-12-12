"""TDD tests for ticket booking, seat management, and booking cancellation."""

from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient


def _create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    code: str = "BOOK-01",
    days_offset: int = 7,
    seconds_offset: int = 0,
    price: float = 50.00,
    seats: int = 10,
) -> dict:
    event_dt = datetime.now(timezone.utc) + timedelta(days=days_offset, seconds=seconds_offset)
    resp = client.post(
        "/api/events",
        json={
            "event_code": code,
            "name": f"Event {code}",
            "venue": "Main Hall",
            "category": "concert",
            "event_datetime": event_dt.isoformat(),
            "ticket_price": price,
            "seats_available": seats,
        },
        headers=admin_headers,
    )
    assert resp.status_code == 201
    return resp.json()


def _register_second_user_headers(client: TestClient) -> dict[str, str]:
    resp = client.post(
        "/api/auth/register",
        json={
            "name": "Second User",
            "email": "second@example.com",
            "password": "Password123",
        },
    )
    assert resp.status_code == 201
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


def test_booking_endpoints_require_authentication(client: TestClient) -> None:
    """Booking, add-seats, my-bookings, and cancel endpoints reject unauthenticated calls."""
    assert client.post("/api/events/1/book", json={"tickets": 1}).status_code == 401
    assert client.post("/api/events/1/add-seats", json={"seats": 10}).status_code == 401
    assert client.get("/api/bookings/me").status_code == 401
    assert client.post("/api/bookings/1/cancel").status_code == 401


def test_book_tickets_success_decrements_seats_and_snapshots_price(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Booking tickets creates a confirmed record with price snapshot and decrements seats."""
    event = _create_event(client, admin_headers, code="SNAP-1", price=42.50, seats=15)

    book_resp = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=user_headers,
    )
    assert book_resp.status_code == 201
    booking = book_resp.json()
    assert booking["event_id"] == event["id"]
    assert booking["tickets"] == 3
    assert float(booking["total_price"]) == 127.50
    assert booking["status"] == "confirmed"
    assert booking["booked_at"] is not None
    assert booking["event"]["event_code"] == "SNAP-1"

    # Verify seats_available decreased from 15 to 12
    ev_resp = client.get(f"/api/events/{event['id']}", headers=user_headers)
    assert ev_resp.status_code == 200
    assert ev_resp.json()["seats_available"] == 12

    # Updating event price later must NOT mutate historical booking total_price
    update_resp = client.put(
        f"/api/events/{event['id']}",
        json={"ticket_price": 99.00},
        headers=admin_headers,
    )
    assert update_resp.status_code == 200

    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(my_bookings) == 1
    assert float(my_bookings[0]["total_price"]) == 127.50


def test_book_tickets_rejects_invalid_counts_and_preserves_seats(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Rejects zero, negative, fractional, or excessive ticket counts without altering seats."""
    event = _create_event(client, admin_headers, code="VAL-1", seats=5)

    for bad_payload in [{"tickets": 0}, {"tickets": -2}, {"tickets": 1.5}, {"tickets": True}]:
        resp = client.post(
            f"/api/events/{event['id']}/book",
            json=bad_payload,
            headers=user_headers,
        )
        assert resp.status_code in (400, 422)

    too_many = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 6},
        headers=user_headers,
    )
    assert too_many.status_code == 400
    assert "seats" in too_many.json()["detail"].lower()

    ev_after = client.get(f"/api/events/{event['id']}", headers=user_headers).json()
    assert ev_after["seats_available"] == 5


def test_book_past_event_is_rejected(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Events whose date and time have already passed cannot be booked."""
    past_event = _create_event(client, admin_headers, code="OLD-1", days_offset=-1, seats=20)

    resp = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 1},
        headers=user_headers,
    )
    assert resp.status_code == 400
    assert "past" in resp.json()["detail"].lower() or "started" in resp.json()["detail"].lower()


def test_add_seats_admin_only_and_validation(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Only admins can add positive whole-number seats to an event."""
    event = _create_event(client, admin_headers, code="SEAT-1", seats=10)

    forbidden = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 25},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    invalid = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 0},
        headers=admin_headers,
    )
    assert invalid.status_code == 422

    added = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )
    assert added.status_code == 200
    assert added.json()["seats_available"] == 60


def test_get_my_bookings_returns_only_logged_in_users_bookings(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/bookings/me isolates bookings to the authenticated user."""
    event = _create_event(client, admin_headers, code="MINE-1", seats=20)
    second_headers = _register_second_user_headers(client)

    client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers)
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 4}, headers=second_headers)

    first_list = client.get("/api/bookings/me", headers=user_headers).json()
    second_list = client.get("/api/bookings/me", headers=second_headers).json()

    assert len(first_list) == 1
    assert first_list[0]["tickets"] == 2
    assert len(second_list) == 1
    assert second_list[0]["tickets"] == 4


def test_cancel_booking_restores_seats_and_prevents_double_or_foreign_cancel(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Cancelling returns seats, prevents duplicate cancellation, and blocks other users."""
    event = _create_event(client, admin_headers, code="CANC-1", seats=10)
    second_headers = _register_second_user_headers(client)

    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=user_headers,
    ).json()
    assert client.get(f"/api/events/{event['id']}", headers=user_headers).json()["seats_available"] == 6

    # Another user (and even admin) cannot cancel someone else's booking
    other_cancel = client.post(f"/api/bookings/{booking['id']}/cancel", headers=second_headers)
    assert other_cancel.status_code == 403
    admin_cancel = client.post(f"/api/bookings/{booking['id']}/cancel", headers=admin_headers)
    assert admin_cancel.status_code == 403

    # Owner cancels successfully
    cancelled = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert client.get(f"/api/events/{event['id']}", headers=user_headers).json()["seats_available"] == 10

    # Cannot cancel twice
    double_cancel = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert double_cancel.status_code == 400
    assert "already cancelled" in double_cancel.json()["detail"].lower()


def test_cannot_cancel_booking_after_event_starts(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """A booking cannot be cancelled once the event start time has passed."""
    event = _create_event(
        client,
        admin_headers,
        code="STARTED-1",
        days_offset=0,
        seconds_offset=30,
        seats=10,
    )
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()

    # Move event start time into the past via admin update
    past_dt = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    client.put(
        f"/api/events/{event['id']}",
        json={"event_datetime": past_dt},
        headers=admin_headers,
    )

    resp = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert resp.status_code == 400
    assert "started" in resp.json()["detail"].lower() or "past" in resp.json()["detail"].lower()


def test_booking_and_add_seats_return_404_for_missing_resources(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Missing event or booking IDs return clear 404 Not Found responses."""
    assert (
        client.post("/api/events/99999/book", json={"tickets": 1}, headers=user_headers).status_code
        == 404
    )
    assert (
        client.post(
            "/api/events/99999/add-seats", json={"seats": 10}, headers=admin_headers
        ).status_code
        == 404
    )
    assert client.post("/api/bookings/99999/cancel", headers=user_headers).status_code == 404

