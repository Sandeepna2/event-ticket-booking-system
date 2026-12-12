"""TDD tests for protected Event CRUD and search endpoints."""

from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient


def _future_iso(days: int = 10) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _past_iso(days: int = 3) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def _sample_event(code: str = "EVT-100", **overrides) -> dict:
    payload = {
        "event_code": code,
        "name": "Symphony Under the Stars",
        "venue": "Grand Amphitheatre",
        "category": "concert",
        "event_datetime": _future_iso(14),
        "ticket_price": 75.00,
        "seats_available": 120,
    }
    payload.update(overrides)
    return payload


def test_events_endpoints_require_authentication(client: TestClient) -> None:
    """Unauthenticated requests to /api/events and /api/events/search return 401."""
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401
    assert client.post("/api/events", json=_sample_event()).status_code == 401
    assert client.put("/api/events/1", json=_sample_event()).status_code == 401
    assert client.delete("/api/events/1").status_code == 401


def test_create_event_admin_only_and_regular_user_forbidden(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Only admins can create events; standard users receive 403 Forbidden."""
    payload = _sample_event("CONF-01", category="conference", name="PyCon Global")

    user_resp = client.post("/api/events", json=payload, headers=user_headers)
    assert user_resp.status_code == 403

    admin_resp = client.post("/api/events", json=payload, headers=admin_headers)
    assert admin_resp.status_code == 201
    data = admin_resp.json()
    assert data["id"] is not None
    assert data["event_code"] == "CONF-01"
    assert data["name"] == "PyCon Global"
    assert data["venue"] == "Grand Amphitheatre"
    assert data["category"] == "conference"
    assert float(data["ticket_price"]) == 75.0
    assert data["seats_available"] == 120


def test_create_event_rejects_duplicate_event_code(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    """Adding an event with an existing event_code (case-insensitive) returns 409."""
    first = client.post(
        "/api/events",
        json=_sample_event("UNIQ-01"),
        headers=admin_headers,
    )
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json=_sample_event("uniq-01", name="Different Event"),
        headers=admin_headers,
    )
    assert duplicate.status_code == 409
    assert "event code" in duplicate.json()["detail"].lower()


def test_list_events_returns_only_upcoming_events_sorted(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/events returns upcoming events sorted chronologically, excluding past ones."""
    client.post(
        "/api/events",
        json=_sample_event("PAST-01", name="Past Show", event_datetime=_past_iso(2)),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event("FUT-02", name="Later Concert", event_datetime=_future_iso(20)),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event("FUT-01", name="Sooner Concert", event_datetime=_future_iso(5)),
        headers=admin_headers,
    )

    response = client.get("/api/events", headers=user_headers)
    assert response.status_code == 200
    events = response.json()
    assert [e["event_code"] for e in events] == ["FUT-01", "FUT-02"]


def test_search_events_by_name_venue_category_date_and_price_range(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/events/search filters by name, venue, category, date range, and price range."""
    now = datetime.now(timezone.utc)
    events = [
        _sample_event(
            "ROCK-1",
            name="Midnight Rock Festival",
            venue="Madison Arena",
            category="concert",
            event_datetime=(now + timedelta(days=5)).isoformat(),
            ticket_price=120.00,
        ),
        _sample_event(
            "TECH-1",
            name="AI Builders Summit",
            venue="Convention Center",
            category="conference",
            event_datetime=(now + timedelta(days=15)).isoformat(),
            ticket_price=250.00,
        ),
        _sample_event(
            "PLAY-1",
            name="Hamlet Reimagined",
            venue="Royal Theatre",
            category="theatre",
            event_datetime=(now + timedelta(days=25)).isoformat(),
            ticket_price=45.00,
        ),
    ]
    for ev in events:
        assert client.post("/api/events", json=ev, headers=admin_headers).status_code == 201

    by_name = client.get("/api/events/search?name=rock", headers=user_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["ROCK-1"]

    by_venue = client.get("/api/events/search?venue=royal", headers=user_headers)
    assert [e["event_code"] for e in by_venue.json()] == ["PLAY-1"]

    by_category = client.get("/api/events/search?category=conference", headers=user_headers)
    assert [e["event_code"] for e in by_category.json()] == ["TECH-1"]

    by_price = client.get(
        "/api/events/search?min_price=50&max_price=150",
        headers=user_headers,
    )
    assert [e["event_code"] for e in by_price.json()] == ["ROCK-1"]

    start = (now + timedelta(days=10)).isoformat()
    end = (now + timedelta(days=20)).isoformat()
    by_date = client.get(
        "/api/events/search",
        params={"start_date": start, "end_date": end},
        headers=user_headers,
    )
    assert [e["event_code"] for e in by_date.json()] == ["TECH-1"]


def test_update_event_admin_only_and_rejects_duplicate_code(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """PUT /api/events/:id updates details for admin and blocks duplicate event codes."""
    ev1 = client.post("/api/events", json=_sample_event("EV-A"), headers=admin_headers).json()
    client.post("/api/events", json=_sample_event("EV-B"), headers=admin_headers)

    forbidden = client.put(
        f"/api/events/{ev1['id']}",
        json={"name": "Hijacked Name"},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    duplicate_code = client.put(
        f"/api/events/{ev1['id']}",
        json={"event_code": "EV-B"},
        headers=admin_headers,
    )
    assert duplicate_code.status_code == 409

    updated = client.put(
        f"/api/events/{ev1['id']}",
        json={"name": "Updated Symphony", "ticket_price": 99.50, "event_code": "EV-A"},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Updated Symphony"
    assert float(updated.json()["ticket_price"]) == 99.50

    missing = client.put(
        "/api/events/99999",
        json={"name": "Ghost"},
        headers=admin_headers,
    )
    assert missing.status_code == 404


def test_delete_event_admin_only(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """DELETE /api/events/:id removes the event only when called by an admin."""
    created = client.post("/api/events", json=_sample_event("DEL-1"), headers=admin_headers).json()

    forbidden = client.delete(f"/api/events/{created['id']}", headers=user_headers)
    assert forbidden.status_code == 403

    deleted = client.delete(f"/api/events/{created['id']}", headers=admin_headers)
    assert deleted.status_code == 200

    listing = client.get("/api/events", headers=user_headers).json()
    assert all(ev["id"] != created["id"] for ev in listing)

    missing = client.delete(f"/api/events/{created['id']}", headers=admin_headers)
    assert missing.status_code == 404
