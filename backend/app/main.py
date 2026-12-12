"""FastAPI application entry point for the Event Ticket Booking System."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import database
from app.config import get_settings
from app.database import Base
import app.models  # noqa: F401
from app.routers import auth, bookings, events


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Ensure database tables exist on application startup."""
    Base.metadata.create_all(bind=database.engine)
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()
    application = FastAPI(
        title="Event Ticket Booking System API",
        description="RESTful API for managing events, seat inventory, and ticket bookings.",
        version="1.0.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(auth.router)
    application.include_router(events.router)
    application.include_router(bookings.router)

    @application.get("/api/health", tags=["Health"])
    def health_check() -> dict[str, str]:
        """Return API health status."""
        return {"status": "ok"}

    return application


app = create_app()
