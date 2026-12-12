"""Authentication business logic service."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest


def normalize_email(email: str) -> str:
    """Normalize email addresses for case-insensitive uniqueness and lookup."""
    return email.strip().lower()


class AuthService:
    """Service responsible for user registration and credential verification."""

    @staticmethod
    def register_user(db: Session, payload: RegisterRequest) -> tuple[User, str]:
        """Register a new standard user and issue an access token."""
        normalized_email = normalize_email(str(payload.email))
        existing_user = db.scalar(select(User).where(User.email == normalized_email))
        if existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email is already registered.",
            )

        user = User(
            name=payload.name,
            email=normalized_email,
            hashed_password=hash_password(payload.password),
            role=UserRole.USER.value,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        token = create_access_token(user_id=user.id, role=user.role)
        return user, token

    @staticmethod
    def authenticate_user(db: Session, payload: LoginRequest) -> tuple[User, str]:
        """Verify user credentials and issue a signed JWT access token."""
        normalized_email = normalize_email(str(payload.email))
        user = db.scalar(select(User).where(User.email == normalized_email))
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        token = create_access_token(user_id=user.id, role=user.role)
        return user, token
