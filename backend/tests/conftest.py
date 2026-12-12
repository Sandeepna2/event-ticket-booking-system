"""Pytest configuration and shared PostgreSQL test fixtures."""

from collections.abc import Generator
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

import app.database as app_database
from app.config import get_settings
from app.core.security import create_access_token, hash_password
from app.database import Base, get_db
import app.models  # noqa: F401
from app.models.user import User, UserRole
from app.main import app

settings = get_settings()

test_engine = create_engine(
    settings.test_database_url,
    pool_pre_ping=True,
)
app_database.engine = test_engine
TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine,
)


@pytest.fixture(scope="session", autouse=True)
def setup_test_database() -> Generator[None, None, None]:
    """Create all tables in the PostgreSQL test database for the test session."""
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    """Provide a clean PostgreSQL session and truncate all tables after each test."""
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        table_names = [table.name for table in reversed(Base.metadata.sorted_tables)]
        if table_names:
            joined = ", ".join(f'"{name}"' for name in table_names)
            session.execute(text(f"TRUNCATE TABLE {joined} RESTART IDENTITY CASCADE"))
            session.commit()
        session.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to the isolated test PostgreSQL session."""

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def regular_user(db_session: Session) -> User:
    """Create and return a persisted standard user."""
    user = User(
        name="Regular User",
        email="user@example.com",
        hashed_password=hash_password("UserPass123"),
        role=UserRole.USER.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    """Create and return a persisted admin user."""
    admin = User(
        name="Admin User",
        email="admin@example.com",
        hashed_password=hash_password("AdminPass123"),
        role=UserRole.ADMIN.value,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


@pytest.fixture()
def user_headers(regular_user: User) -> dict[str, str]:
    """Return Authorization headers for the standard user."""
    token = create_access_token(user_id=regular_user.id, role=regular_user.role)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(admin_user: User) -> dict[str, str]:
    """Return Authorization headers for the admin user."""
    token = create_access_token(user_id=admin_user.id, role=admin_user.role)
    return {"Authorization": f"Bearer {token}"}
