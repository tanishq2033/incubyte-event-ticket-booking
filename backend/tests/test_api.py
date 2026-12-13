from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app import create_app


@pytest.fixture
def client(tmp_path):
    app = create_app(
        database_path=str(tmp_path / "events.sqlite3"),
        admin_email="admin@example.com",
        admin_password="admin-password",
    )
    with TestClient(app) as test_client:
        yield test_client


def register(client, email="user@example.com", password="user-password"):
    response = client.post(
        "/api/auth/register", json={"email": email, "password": password}
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def event_payload(**overrides):
    payload = {
        "event_code": "EVT-2035-001",
        "name": "Summer Music Festival",
        "venue": "Central Park",
        "category": "Music",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "ticket_price": 45.5,
        "available_seats": 20,
    }
    return payload | overrides


def create_event(client, token, **overrides):
    return client.post(
        "/api/events",
        headers={"Authorization": f"Bearer {token}"},
        json=event_payload(**overrides),
    )


def test_register_login_and_role_assignment(client):
    token = register(client)
    profile = client.get(
        "/api/bookings/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert profile.status_code == 200
    assert profile.json() == []

    login = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "user-password"},
    )
    assert login.status_code == 200
    assert login.json()["access_token"]
    assert login.json()["role"] == "user"


def test_registration_rejects_duplicate_email_and_invalid_login(client):
    register(client)
    duplicate = client.post(
        "/api/auth/register",
        json={"email": "user@example.com", "password": "another-password"},
    )
    invalid_login = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "wrong-password"},
    )
    assert duplicate.status_code == 409
    assert invalid_login.status_code == 401


def test_only_admin_can_manage_events_and_codes_are_unique(client):
    user_token = register(client)
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()
    admin_token = admin_login["access_token"]

    denied = create_event(client, user_token)
    created = create_event(client, admin_token)
    duplicate = create_event(client, admin_token)

    assert denied.status_code == 403
    assert created.status_code == 201
    assert created.json()["available_seats"] == 20
    assert duplicate.status_code == 409


def test_event_search_filters_upcoming_events(client):
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()["access_token"]
    create_event(client, admin_token)
    create_event(
        client,
        admin_token,
        event_code="EVT-2035-002",
        name="Indie Film Night",
        venue="Riverside Cinema",
        category="Film",
        ticket_price=12,
    )

    all_events = client.get("/api/events")
    filtered = client.get(
        "/api/events/search",
        params={"category": "music", "min_price": 20, "max_price": 50},
    )
    assert all_events.status_code == 200
    assert len(all_events.json()) == 2
    assert [item["name"] for item in filtered.json()] == [
        "Summer Music Festival"
    ]


def test_booking_enforces_quantity_availability_and_snapshots_price(client):
    user_token = register(client)
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()["access_token"]
    event = create_event(client, admin_token, available_seats=3).json()
    auth = {"Authorization": f"Bearer {user_token}"}

    invalid_quantity = client.post(
        f"/api/events/{event['id']}/book", headers=auth, json={"tickets": 0}
    )
    oversized = client.post(
        f"/api/events/{event['id']}/book", headers=auth, json={"tickets": 4}
    )
    booked = client.post(
        f"/api/events/{event['id']}/book", headers=auth, json={"tickets": 2}
    )
    updated = client.get("/api/events", headers=auth)

    assert invalid_quantity.status_code == 422
    assert oversized.status_code == 409
    assert booked.status_code == 201
    assert booked.json()["status"] == "confirmed"
    assert booked.json()["total_price"] == 91
    assert updated.json()[0]["available_seats"] == 1


def test_cancellation_is_owner_only_idempotent_and_restores_seats(client):
    first_token = register(client)
    second_token = register(client, "other@example.com", "other-password")
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()["access_token"]
    event = create_event(client, admin_token, available_seats=5).json()
    booking = client.post(
        f"/api/events/{event['id']}/book",
        headers={"Authorization": f"Bearer {first_token}"},
        json={"tickets": 2},
    ).json()

    denied = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {second_token}"},
    )
    cancelled = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {first_token}"},
    )
    repeated = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {first_token}"},
    )
    seats = client.get("/api/events", headers={"Authorization": f"Bearer {first_token}"})

    assert denied.status_code == 403
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert repeated.status_code == 409
    assert seats.json()[0]["available_seats"] == 5


def test_admin_can_add_seats_and_booking_rejects_past_events(client):
    user_token = register(client)
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()["access_token"]
    past = create_event(
        client,
        admin_token,
        starts_at=(datetime.now(timezone.utc) - timedelta(days=2)).isoformat(),
    ).json()
    add_seats = client.post(
        f"/api/events/{past['id']}/add-seats",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"seats": 5},
    )
    booking = client.post(
        f"/api/events/{past['id']}/book",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"tickets": 1},
    )
    assert add_seats.status_code == 200
    assert booking.status_code == 409
