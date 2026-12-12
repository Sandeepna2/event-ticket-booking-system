"""Timezone and datetime normalization helpers."""

from datetime import datetime, timezone


def ensure_utc(dt: datetime) -> datetime:
    """Normalize naive datetimes to UTC and convert aware datetimes to UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)
