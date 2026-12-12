"""TDD tests for user registration, JWT login, and protected auth endpoints."""

from fastapi.testclient import TestClient


def test_register_user_succeeds(client: TestClient) -> None:
    """POST /api/auth/register creates a standard user and returns a JWT token."""
    payload = {
        "name": "Alice Johnson",
        "email": "Alice@Example.com",
        "password": "StrongPassword123",
    }
    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert data["token_type"] == "bearer"
    assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
    assert data["user"]["name"] == "Alice Johnson"
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["role"] == "user"
    assert "password" not in data["user"]
    assert "hashed_password" not in data["user"]


def test_register_duplicate_email_is_rejected(client: TestClient) -> None:
    """POST /api/auth/register rejects duplicate emails (case-insensitive) with 409."""
    payload = {
        "name": "Alice Johnson",
        "email": "alice@example.com",
        "password": "StrongPassword123",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/auth/register",
        json={
            "name": "Alice Clone",
            "email": "ALICE@example.com",
            "password": "AnotherPassword123",
        },
    )
    assert duplicate.status_code == 409
    assert "already registered" in duplicate.json()["detail"].lower()


def test_register_rejects_short_password_and_invalid_email(client: TestClient) -> None:
    """POST /api/auth/register validates email format and minimum password length."""
    bad_email = client.post(
        "/api/auth/register",
        json={"name": "Bob", "email": "not-an-email", "password": "StrongPassword123"},
    )
    assert bad_email.status_code == 422

    short_password = client.post(
        "/api/auth/register",
        json={"name": "Bob", "email": "bob@example.com", "password": "123"},
    )
    assert short_password.status_code == 422


def test_login_with_valid_credentials_returns_jwt(client: TestClient) -> None:
    """POST /api/auth/login returns a valid JWT token for registered credentials."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Bob Builder",
            "email": "bob@example.com",
            "password": "SecretPassword99",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": "BOB@example.com", "password": "SecretPassword99"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "bob@example.com"
    assert data["user"]["role"] == "user"
    assert isinstance(data["access_token"], str)


def test_login_with_invalid_credentials_returns_401(client: TestClient) -> None:
    """POST /api/auth/login rejects unknown email or wrong password with 401."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Charlie",
            "email": "charlie@example.com",
            "password": "CorrectPassword1",
        },
    )

    wrong_password = client.post(
        "/api/auth/login",
        json={"email": "charlie@example.com", "password": "WrongPassword!"},
    )
    assert wrong_password.status_code == 401

    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "CorrectPassword1"},
    )
    assert unknown_email.status_code == 401


def test_auth_me_requires_valid_bearer_token(client: TestClient) -> None:
    """GET /api/auth/me returns profile for valid JWT and 401 for missing/bad token."""
    unauthenticated = client.get("/api/auth/me")
    assert unauthenticated.status_code == 401

    bad_token = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert bad_token.status_code == 401

    register_resp = client.post(
        "/api/auth/register",
        json={
            "name": "Dana Prince",
            "email": "dana@example.com",
            "password": "SecurePassword123",
        },
    )
    token = register_resp.json()["access_token"]

    me_resp = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "dana@example.com"
    assert me_resp.json()["name"] == "Dana Prince"
    assert me_resp.json()["role"] == "user"
