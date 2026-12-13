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


def test_admin_can_create_event_with_required_api_field_names(client):
    login = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    )
    assert login.status_code == 200
    payload = {
        "event_code": "EVT-CONTRACT-001",
        "name": "Tech Conference",
        "venue": "Mumbai Convention Centre",
        "category": "Technology",
        "date_time": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "ticket_price": 500,
        "seats_available": 100,
    }

    response = client.post(
        "/api/events",
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
        json=payload,
    )

    assert response.status_code == 201, response.text
    event = response.json()
    assert event["date_time"] == payload["date_time"]
    assert event["seats_available"] == 100
    assert event["event_code"] == payload["event_code"]
    assert event["ticket_price"] == 500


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


def test_event_routes_require_authentication(client):
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401


def test_configured_frontend_is_served_with_spa_fallback_and_api_404(
    tmp_path, monkeypatch
):
    static_dir = tmp_path / "static"
    assets_dir = static_dir / "assets"
    assets_dir.mkdir(parents=True)
    (static_dir / "index.html").write_text("<main>Gather app</main>")
    (assets_dir / "app.js").write_text("window.gather = true;")
    monkeypatch.setenv("STATIC_DIR", str(static_dir))
    app = create_app(database_path=str(tmp_path / "deployment.sqlite3"))

    with TestClient(app) as deployed_client:
        homepage = deployed_client.get("/")
        client_route = deployed_client.get("/events/42")
        asset = deployed_client.get("/assets/app.js")
        unknown_api = deployed_client.get("/api/unknown")
        health = deployed_client.get("/health")

    assert homepage.status_code == 200
    assert homepage.text == "<main>Gather app</main>"
    assert client_route.status_code == 200
    assert client_route.text == homepage.text
    assert asset.status_code == 200
    assert asset.text == "window.gather = true;"
    assert unknown_api.status_code == 404
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}


def test_cors_preflight_allows_local_frontend_bearer_requests(client):
    response = client.options(
        "/api/bookings/1/cancel",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "POST" in response.headers["access-control-allow-methods"]
    assert "authorization" in response.headers["access-control-allow-headers"].lower()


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
    user_token = register(client)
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

    auth = {"Authorization": f"Bearer {user_token}"}
    all_events = client.get("/api/events", headers=auth)
    filtered = client.get(
        "/api/events/search",
        headers=auth,
        params={"category": "music", "min_price": 20, "max_price": 50},
    )
    name_filtered = client.get(
        "/api/events/search",
        headers=auth,
        params={"name": "summer music"},
    )
    date_filtered = client.get(
        "/api/events/search",
        headers=auth,
        params={
            "start_date": (datetime.now(timezone.utc) + timedelta(days=29)).date().isoformat(),
            "end_date": (datetime.now(timezone.utc) + timedelta(days=31)).date().isoformat(),
        },
    )
    venue_filtered = client.get(
        "/api/events/search",
        headers=auth,
        params={"venue": "riverside", "end_date": "2035-12-31"},
    )
    assert all_events.status_code == 200
    assert len(all_events.json()) == 2
    assert [item["name"] for item in filtered.json()] == [
        "Summer Music Festival"
    ]
    assert [item["name"] for item in name_filtered.json()] == [
        "Summer Music Festival"
    ]
    assert len(date_filtered.json()) == 2
    assert [item["name"] for item in venue_filtered.json()] == ["Indie Film Night"]


def test_admin_can_update_and_delete_events_but_not_delete_booked_event(client):
    user_token = register(client)
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()["access_token"]
    admin_auth = {"Authorization": f"Bearer {admin_token}"}
    user_auth = {"Authorization": f"Bearer {user_token}"}
    event = create_event(client, admin_token).json()
    updated = client.put(
        f"/api/events/{event['id']}",
        headers=admin_auth,
        json={"name": "Summer Sessions", "ticket_price": 50},
    )
    booked = client.post(
        f"/api/events/{event['id']}/book",
        headers=user_auth,
        json={"tickets": 1},
    )
    cannot_delete = client.delete(f"/api/events/{event['id']}", headers=admin_auth)
    empty_event = create_event(
        client, admin_token, event_code="EVT-2035-003"
    ).json()
    deleted = client.delete(f"/api/events/{empty_event['id']}", headers=admin_auth)

    assert updated.status_code == 200
    assert updated.json()["name"] == "Summer Sessions"
    assert updated.json()["ticket_price"] == 50
    assert booked.status_code == 201
    assert cannot_delete.status_code == 409
    assert deleted.status_code == 204


def test_event_code_is_unique_on_update_and_booking_price_is_a_snapshot(client):
    user_token = register(client)
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()["access_token"]
    admin_auth = {"Authorization": f"Bearer {admin_token}"}
    user_auth = {"Authorization": f"Bearer {user_token}"}
    first = create_event(client, admin_token).json()
    second = create_event(
        client, admin_token, event_code="EVT-2035-002", name="Another Event"
    ).json()

    duplicate_code = client.put(
        f"/api/events/{first['id']}",
        headers=admin_auth,
        json={"event_code": second["event_code"]},
    )
    booking = client.post(
        f"/api/events/{first['id']}/book",
        headers=user_auth,
        json={"tickets": 2},
    ).json()
    price_change = client.put(
        f"/api/events/{first['id']}",
        headers=admin_auth,
        json={"ticket_price": 100},
    )
    personal_bookings = client.get("/api/bookings/me", headers=user_auth).json()

    assert duplicate_code.status_code == 409
    assert price_change.status_code == 200
    assert booking["total_price"] == 91
    assert personal_bookings[0]["total_price"] == 91


def test_booking_enforces_quantity_availability_and_snapshots_price(client):
    user_token = register(client)
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    ).json()["access_token"]
    event = create_event(client, admin_token, available_seats=3).json()
    auth = {"Authorization": f"Bearer {user_token}"}

    invalid_responses = [
        client.post(
            f"/api/events/{event['id']}/book", headers=auth, json={"tickets": tickets}
        )
        for tickets in (1.5, 0, -1, 4)
    ]
    seats_after_invalid = client.get("/api/events", headers=auth).json()[0][
        "available_seats"
    ]
    booked = client.post(
        f"/api/events/{event['id']}/book", headers=auth, json={"tickets": 2}
    )
    updated = client.get("/api/events", headers=auth)

    assert [response.status_code for response in invalid_responses] == [
        422,
        422,
        422,
        409,
    ]
    assert all(
        response.json().get("detail")
        for response in invalid_responses
    )
    assert seats_after_invalid == 3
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

    late_event = create_event(
        client, admin_token, event_code="EVT-2035-004", available_seats=1
    ).json()
    late_booking = client.post(
        f"/api/events/{late_event['id']}/book",
        headers={"Authorization": f"Bearer {first_token}"},
        json={"tickets": 1},
    ).json()
    client.put(
        f"/api/events/{late_event['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "starts_at": (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
        },
    )
    too_late = client.post(
        f"/api/bookings/{late_booking['id']}/cancel",
        headers={"Authorization": f"Bearer {first_token}"},
    )
    assert too_late.status_code == 409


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
    invalid_seat_additions = [
        client.post(
            f"/api/events/{past['id']}/add-seats",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"seats": seats},
        )
        for seats in (0, -1, 1.5)
    ]
    seats_after_invalid = add_seats.json()["available_seats"]
    booking = client.post(
        f"/api/events/{past['id']}/book",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"tickets": 1},
    )
    assert add_seats.status_code == 200
    assert [response.status_code for response in invalid_seat_additions] == [
        422,
        422,
        422,
    ]
    assert seats_after_invalid == 25
    assert booking.status_code == 409


@pytest.fixture
def admin(client):
    login = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin-password"},
    )
    return login.json()["access_token"]


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_update_and_search_use_public_event_fields(client, admin):
    event = create_event(client, admin).json()
    changes = {
        "date_time": (datetime.now(timezone.utc) + timedelta(days=4)).isoformat(),
        "seats_available": 7,
    }
    result = client.put(f"/api/events/{event['id']}", headers=bearer(admin), json=changes)
    assert result.status_code == 200
    assert changes.items() <= result.json().items()
    found = client.get("/api/events/search", headers=bearer(admin)).json()
    assert changes.items() <= found[0].items()


def test_invalid_event_changes_leave_original_intact(client, admin):
    event = create_event(client, admin).json()
    for change in ({"name": None}, {"venue": "  "}, {"available_seats": True},
                   {"ticket_price": False}, {"starts_at": None}):
        response = client.put(f"/api/events/{event['id']}", headers=bearer(admin), json=change)
        assert response.status_code == 422, change
    assert client.get("/api/events", headers=bearer(admin)).json() == [event]


def test_creation_rejects_blank_fields_and_invalid_seats(client, admin):
    for key in ("event_code", "name", "venue", "category"):
        assert create_event(client, admin, **{key: "  "}).status_code == 422
    assert create_event(client, admin, available_seats=True).status_code == 422


@pytest.mark.parametrize("action,key", [("book", "tickets"), ("add-seats", "seats")])
def test_only_integer_counts_can_change_inventory(client, admin, action, key):
    event = create_event(client, admin).json()
    for value in (True, "1", 1.5, 0, -1):
        result = client.post(
            f"/api/events/{event['id']}/{action}", headers=bearer(admin), json={key: value}
        )
        assert result.status_code == 422, value
    assert client.get("/api/events", headers=bearer(admin)).json() == [event]
    assert client.get("/api/bookings/me", headers=bearer(admin)).json() == []


def test_last_seat_can_only_be_sold_once(client, admin):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier

    event = create_event(client, admin, available_seats=1).json()
    users = [register(client, f"buyer{i}@example.com") for i in range(2)]
    ready = Barrier(2)

    def buy(token):
        ready.wait(timeout=5)
        return client.post(
            f"/api/events/{event['id']}/book", headers=bearer(token), json={"tickets": 1}
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(buy, users)) == [201, 409]
    assert client.get("/api/events", headers=bearer(admin)).json()[0]["seats_available"] == 0
    histories = [client.get("/api/bookings/me", headers=bearer(t)).json() for t in users]
    assert sorted(map(len, histories)) == [0, 1]


def test_bookings_survive_reopening_database(client, admin):
    event = create_event(client, admin).json()
    token = register(client)
    booking = client.post(
        f"/api/events/{event['id']}/book", headers=bearer(token), json={"tickets": 2}
    )
    assert booking.status_code == 201
    with TestClient(create_app(database_path=client.app.state.database_path)) as reopened:
        login = reopened.post("/api/auth/login", json={
            "email": "user@example.com", "password": "user-password"
        })
        headers = bearer(login.json()["access_token"])
        assert reopened.get("/api/bookings/me", headers=headers).json() == [booking.json()]
        assert reopened.get("/api/events", headers=headers).json()[0]["seats_available"] == 18


def test_expired_and_malformed_tokens_are_rejected(client, monkeypatch):
    import time

    token = register(client)
    expiry = time.time() + 3601
    monkeypatch.setattr(time, "time", lambda: expiry)
    for invalid in (token, "malformed", "a.b.c"):
        assert client.get("/api/events", headers=bearer(invalid)).status_code == 401


def test_unconfigured_apps_do_not_share_a_predictable_secret(tmp_path, monkeypatch):
    monkeypatch.delenv("TOKEN_SECRET", raising=False)
    first = create_app(str(tmp_path / "first.sqlite3"))
    second = create_app(str(tmp_path / "second.sqlite3"))
    assert first.state.token_secret != second.state.token_secret


def test_all_protected_operations_require_auth_and_admin_writes_require_role(client, admin):
    event = create_event(client, admin).json()
    path = f"/api/events/{event['id']}"
    user = bearer(register(client))
    writes = [
        ("POST", "/api/events", event_payload(event_code="OTHER")),
        ("PUT", path, {"name": "Changed"}),
        ("POST", path + "/add-seats", {"seats": 3}),
        ("DELETE", path, None),
    ]
    for method, url, body in writes:
        assert client.request(method, url, json=body, headers=user).status_code == 403
    for method, url, body in writes + [
        ("GET", "/api/events", None),
        ("GET", "/api/events/search", None),
        ("GET", "/api/bookings/me", None),
        ("POST", path + "/book", {"tickets": 1}),
        ("POST", "/api/bookings/1/cancel", None),
    ]:
        assert client.request(method, url, json=body).status_code == 401
    assert client.get("/api/events", headers=user).json() == [event]
