"""Idempotent database seed script for local development and demo data."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy import select

from app.core.security import hash_password
from app.database import Base, SessionLocal, engine
from app.models import Event, User, UserRole


def seed_database() -> None:
    """Create tables if needed and seed sample users and events idempotently."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        demo_users = [
            {
                "name": "StagePass Admin",
                "email": "admin@stagepass.io",
                "password": "AdminPass123!",
                "role": UserRole.ADMIN.value,
            },
            {
                "name": "Alex Rivera",
                "email": "alex@stagepass.io",
                "password": "UserPass123!",
                "role": UserRole.USER.value,
            },
        ]

        for user_data in demo_users:
            existing = db.scalar(select(User).where(User.email == user_data["email"]))
            if existing is None:
                db.add(
                    User(
                        name=user_data["name"],
                        email=user_data["email"],
                        hashed_password=hash_password(user_data["password"]),
                        role=user_data["role"],
                    )
                )

        now = datetime.now(timezone.utc)
        sample_events = [
            {
                "event_code": "CON-2026-01",
                "name": "Neon Horizon Synthwave Live",
                "venue": "Skyline Arena, Austin",
                "category": "concert",
                "event_datetime": now + timedelta(days=5, hours=3),
                "ticket_price": Decimal("89.00"),
                "seats_available": 140,
            },
            {
                "event_code": "TECH-2026-02",
                "name": "FastAPI & Cloud Systems Summit",
                "venue": "Moscone West, San Francisco",
                "category": "conference",
                "event_datetime": now + timedelta(days=12, hours=1),
                "ticket_price": Decimal("249.00"),
                "seats_available": 65,
            },
            {
                "event_code": "SPT-2026-03",
                "name": "Premier City Derby Finals",
                "venue": "National Stadium, Chicago",
                "category": "sports",
                "event_datetime": now + timedelta(days=18, hours=5),
                "ticket_price": Decimal("135.00"),
                "seats_available": 0,
            },
            {
                "event_code": "THT-2026-04",
                "name": "The Glass Orchestra",
                "venue": "Royal Lyric Theatre, New York",
                "category": "theatre",
                "event_datetime": now + timedelta(days=24, hours=4),
                "ticket_price": Decimal("68.50"),
                "seats_available": 42,
            },
            {
                "event_code": "CON-2026-05",
                "name": "Acoustic Courtyard Sessions",
                "venue": "Botanical Pavilion, Seattle",
                "category": "concert",
                "event_datetime": now + timedelta(days=31, hours=2),
                "ticket_price": Decimal("45.00"),
                "seats_available": 88,
            },
            {
                "event_code": "TECH-2026-06",
                "name": "AI Engineering Workshop Live",
                "venue": "Innovation Hub, Boston",
                "category": "conference",
                "event_datetime": now - timedelta(hours=3),
                "ticket_price": Decimal("120.00"),
                "seats_available": 15,
            },
        ]

        for event_data in sample_events:
            existing_event = db.scalar(
                select(Event).where(Event.event_code == event_data["event_code"])
            )
            if existing_event is None:
                db.add(Event(**event_data))

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
    print("Database seeded successfully.")
