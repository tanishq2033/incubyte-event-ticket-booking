import os
import re
import sqlite3
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from .database import connect, initialize_database
from .security import (
    create_access_token,
    hash_password,
    read_access_token,
    verify_password,
)


class Credentials(BaseModel):
    email: str
    password: str = Field(min_length=8)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise ValueError("A valid email address is required")
        return email


class EventFields(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)

    @model_validator(mode="before")
    @classmethod
    def accept_legacy_names(cls, data):
        if isinstance(data, dict):
            data = data.copy()
            for old, new in (("starts_at", "date_time"), ("available_seats", "seats_available")):
                if old in data and new not in data:
                    data[new] = data.pop(old)
        return data


class EventInput(EventFields):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=160)
    venue: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=80)
    date_time: str
    ticket_price: float = Field(ge=0, allow_inf_nan=False)
    seats_available: int = Field(ge=0)

    @field_validator("date_time")
    @classmethod
    def validate_starts_at(cls, value: str) -> str:
        return _parse_datetime(value).isoformat()


class EventUpdate(EventFields):
    event_code: Optional[str] = Field(default=None, min_length=1, max_length=50)
    name: Optional[str] = Field(default=None, min_length=1, max_length=160)
    venue: Optional[str] = Field(default=None, min_length=1, max_length=160)
    category: Optional[str] = Field(default=None, min_length=1, max_length=80)
    date_time: Optional[str] = None
    ticket_price: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)
    seats_available: Optional[int] = Field(default=None, ge=0)

    @field_validator("date_time")
    @classmethod
    def validate_starts_at(cls, value: Optional[str]) -> Optional[str]:
        return _parse_datetime(value).isoformat() if value is not None else None


class BookingInput(BaseModel):
    tickets: int = Field(ge=1, strict=True)


class SeatInput(BaseModel):
    seats: int = Field(ge=1, strict=True)


def create_app(
    database_path: Optional[str] = None,
    admin_email: Optional[str] = None,
    admin_password: Optional[str] = None,
    token_secret: Optional[str] = None,
) -> FastAPI:
    db_path = database_path or os.getenv("DATABASE_PATH", "data/events.sqlite3")
    secret = token_secret or os.getenv("TOKEN_SECRET", "development-only-change-me")
    initialize_database(db_path)
    _seed_admin(db_path, admin_email or os.getenv("ADMIN_EMAIL"), admin_password or os.getenv("ADMIN_PASSWORD"))

    app = FastAPI(title="Event Ticket Booking API", version="1.0.0")
    app.state.database_path = db_path
    app.state.token_secret = secret
    app.add_middleware(
        CORSMiddleware,
        allow_origins=os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(","),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    def get_connection():
        connection = connect(db_path)
        try:
            yield connection
        finally:
            connection.close()

    def current_user(
        authorization: Optional[str] = Header(default=None),
        connection: sqlite3.Connection = Depends(get_connection),
    ) -> dict:
        if not authorization or not authorization.lower().startswith("bearer "):
            raise HTTPException(status_code=401, detail="Authentication required")
        try:
            claims = read_access_token(authorization[7:].strip(), secret)
        except ValueError as error:
            raise HTTPException(status_code=401, detail="Invalid or expired token") from error
        user = connection.execute(
            "SELECT id, email, role FROM users WHERE id = ?", (int(claims["sub"]),)
        ).fetchone()
        if user is None or user["role"] != claims["role"]:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        return dict(user)

    def admin_user(user: dict = Depends(current_user)) -> dict:
        if user["role"] != "admin":
            raise HTTPException(status_code=403, detail="Admin access required")
        return user

    @app.post("/api/auth/register", status_code=201)
    def register(
        credentials: Credentials,
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        try:
            cursor = connection.execute(
                "INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'user')",
                (credentials.email, hash_password(credentials.password)),
            )
            connection.commit()
        except sqlite3.IntegrityError as error:
            raise HTTPException(status_code=409, detail="Email is already registered") from error
        return _auth_response(cursor.lastrowid, credentials.email, "user", secret)

    @app.post("/api/auth/login")
    def login(
        credentials: Credentials,
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        user = connection.execute(
            "SELECT id, email, password_hash, role FROM users WHERE email = ?",
            (credentials.email,),
        ).fetchone()
        if user is None or not verify_password(credentials.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        return _auth_response(user["id"], user["email"], user["role"], secret)

    @app.get("/api/events")
    def list_events(
        user: dict = Depends(current_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        rows = connection.execute(
            "SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at",
            (_now_iso(),),
        ).fetchall()
        return [_event_dict(row) for row in rows]

    @app.get("/api/events/search")
    def search_events(
        name: Optional[str] = None,
        venue: Optional[str] = None,
        category: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        min_price: Optional[float] = Query(default=None, ge=0),
        max_price: Optional[float] = Query(default=None, ge=0),
        user: dict = Depends(current_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        clauses = ["starts_at > ?"]
        values: list = [_now_iso()]
        for field, term in (("name", name), ("venue", venue), ("category", category)):
            if term:
                clauses.append(f"LOWER({field}) LIKE ?")
                values.append(f"%{term.strip().lower()}%")
        if start_date:
            clauses.append("starts_at >= ?")
            values.append(_date_boundary(start_date, end=False))
        if end_date:
            clauses.append("starts_at <= ?")
            values.append(_date_boundary(end_date, end=True))
        if min_price is not None:
            clauses.append("ticket_price >= ?")
            values.append(min_price)
        if max_price is not None:
            clauses.append("ticket_price <= ?")
            values.append(max_price)
        rows = connection.execute(
            f"SELECT * FROM events WHERE {' AND '.join(clauses)} ORDER BY starts_at",
            values,
        ).fetchall()
        return [_event_dict(row) for row in rows]

    @app.post("/api/events", status_code=201)
    def create_event(
        event: EventInput,
        user: dict = Depends(admin_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        try:
            cursor = connection.execute(
                """INSERT INTO events
                (event_code, name, venue, category, starts_at, ticket_price, available_seats)
                VALUES (?, ?, ?, ?, ?, ?, ?)""",
                tuple(event.model_dump().values()),
            )
            connection.commit()
        except sqlite3.IntegrityError as error:
            raise HTTPException(status_code=409, detail="Event code already exists") from error
        return _get_event(connection, cursor.lastrowid)

    @app.put("/api/events/{event_id}")
    def update_event(
        event_id: int,
        update: EventUpdate,
        user: dict = Depends(admin_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        changes = update.model_dump(exclude_unset=True)
        if None in changes.values():
            raise HTTPException(status_code=422, detail="Event fields cannot be null")
        columns = {"date_time": "starts_at", "seats_available": "available_seats"}
        changes = {columns.get(key, key): value for key, value in changes.items()}
        if not changes:
            raise HTTPException(status_code=422, detail="At least one field is required")
        if _get_event_row(connection, event_id) is None:
            raise HTTPException(status_code=404, detail="Event not found")
        assignments = ", ".join(f"{key} = ?" for key in changes)
        try:
            connection.execute(
                f"UPDATE events SET {assignments} WHERE id = ?",
                [*changes.values(), event_id],
            )
            connection.commit()
        except sqlite3.IntegrityError as error:
            raise HTTPException(status_code=409, detail="Event code already exists") from error
        return _get_event(connection, event_id)

    @app.delete("/api/events/{event_id}", status_code=204)
    def delete_event(
        event_id: int,
        user: dict = Depends(admin_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        if _get_event_row(connection, event_id) is None:
            raise HTTPException(status_code=404, detail="Event not found")
        booking = connection.execute(
            "SELECT id FROM bookings WHERE event_id = ? LIMIT 1", (event_id,)
        ).fetchone()
        if booking is not None:
            raise HTTPException(status_code=409, detail="Cannot delete an event with bookings")
        cursor = connection.execute("DELETE FROM events WHERE id = ?", (event_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Event not found")
        connection.commit()

    @app.post("/api/events/{event_id}/book", status_code=201)
    def book_event(
        event_id: int,
        booking: BookingInput,
        user: dict = Depends(current_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        try:
            connection.execute("BEGIN IMMEDIATE")
            event = _get_event_row(connection, event_id)
            if event is None:
                raise HTTPException(status_code=404, detail="Event not found")
            if _parse_datetime(event["starts_at"]) <= datetime.now(timezone.utc):
                raise HTTPException(status_code=409, detail="Event has already started")
            if booking.tickets > event["available_seats"]:
                raise HTTPException(status_code=409, detail="Not enough seats available")
            remaining = event["available_seats"] - booking.tickets
            connection.execute(
                "UPDATE events SET available_seats = ? WHERE id = ?",
                (remaining, event_id),
            )
            cursor = connection.execute(
                """INSERT INTO bookings
                (user_id, event_id, tickets, total_price, status, created_at)
                VALUES (?, ?, ?, ?, 'confirmed', ?)""",
                (
                    user["id"],
                    event_id,
                    booking.tickets,
                    round(event["ticket_price"] * booking.tickets, 2),
                    _now_iso(),
                ),
            )
            connection.commit()
        except HTTPException:
            connection.rollback()
            raise
        except Exception:
            connection.rollback()
            raise
        return _get_booking(connection, cursor.lastrowid)

    @app.post("/api/events/{event_id}/add-seats")
    def add_seats(
        event_id: int,
        addition: SeatInput,
        user: dict = Depends(admin_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        cursor = connection.execute(
            "UPDATE events SET available_seats = available_seats + ? WHERE id = ?",
            (addition.seats, event_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Event not found")
        connection.commit()
        return _get_event(connection, event_id)

    @app.get("/api/bookings/me")
    def my_bookings(
        user: dict = Depends(current_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        rows = connection.execute(
            """SELECT b.*, e.event_code, e.name AS event_name, e.venue, e.starts_at
            FROM bookings b JOIN events e ON e.id = b.event_id
            WHERE b.user_id = ? ORDER BY b.created_at DESC""",
            (user["id"],),
        ).fetchall()
        return [_booking_dict(row) for row in rows]

    @app.post("/api/bookings/{booking_id}/cancel")
    def cancel_booking(
        booking_id: int,
        user: dict = Depends(current_user),
        connection: sqlite3.Connection = Depends(get_connection),
    ):
        try:
            connection.execute("BEGIN IMMEDIATE")
            booking = connection.execute(
                """SELECT b.*, e.starts_at FROM bookings b
                JOIN events e ON e.id = b.event_id WHERE b.id = ?""",
                (booking_id,),
            ).fetchone()
            if booking is None:
                raise HTTPException(status_code=404, detail="Booking not found")
            if booking["user_id"] != user["id"]:
                raise HTTPException(status_code=403, detail="Booking belongs to another user")
            if booking["status"] != "confirmed":
                raise HTTPException(status_code=409, detail="Booking is already cancelled")
            if _parse_datetime(booking["starts_at"]) <= datetime.now(timezone.utc):
                raise HTTPException(status_code=409, detail="Event has already started")
            connection.execute(
                "UPDATE bookings SET status = 'cancelled' WHERE id = ?", (booking_id,)
            )
            connection.execute(
                "UPDATE events SET available_seats = available_seats + ? WHERE id = ?",
                (booking["tickets"], booking["event_id"]),
            )
            connection.commit()
        except HTTPException:
            connection.rollback()
            raise
        except Exception:
            connection.rollback()
            raise
        return _get_booking(connection, booking_id)

    return app


def _seed_admin(database_path: str, email: Optional[str], password: Optional[str]) -> None:
    if not email and not password:
        return
    if not email or not password:
        raise ValueError("Both ADMIN_EMAIL and ADMIN_PASSWORD must be configured")
    normalized_email = email.strip().lower()
    with connect(database_path) as connection:
        existing = connection.execute(
            "SELECT id FROM users WHERE email = ?", (normalized_email,)
        ).fetchone()
        if existing is None:
            connection.execute(
                "INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'admin')",
                (normalized_email, hash_password(password)),
            )
            connection.commit()


def _auth_response(user_id: int, email: str, role: str, secret: str) -> dict:
    return {
        "access_token": create_access_token(user_id, role, secret),
        "token_type": "bearer",
        "email": email,
        "role": role,
    }


def _parse_datetime(value: str) -> datetime:
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (TypeError, ValueError) as error:
        raise ValueError("Date/time must be a valid ISO-8601 value") from error
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _date_boundary(value: str, end: bool) -> str:
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError as error:
        raise HTTPException(status_code=422, detail="Date filters must use ISO-8601") from error
    if len(value) == 10:
        parsed = parsed.replace(
            hour=23 if end else 0,
            minute=59 if end else 0,
            second=59 if end else 0,
            microsecond=999999 if end else 0,
            tzinfo=timezone.utc,
        )
    elif parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc).isoformat()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _event_dict(row: sqlite3.Row) -> dict:
    return dict(row, date_time=row["starts_at"], seats_available=row["available_seats"])


def _get_event_row(connection: sqlite3.Connection, event_id: int):
    return connection.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()


def _get_event(connection: sqlite3.Connection, event_id: int) -> dict:
    row = _get_event_row(connection, event_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Event not found")
    return _event_dict(row)


def _get_booking(connection: sqlite3.Connection, booking_id: int) -> dict:
    row = connection.execute(
        """SELECT b.*, e.event_code, e.name AS event_name, e.venue, e.starts_at
        FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.id = ?""",
        (booking_id,),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Booking not found")
    return _booking_dict(row)


def _booking_dict(row: sqlite3.Row) -> dict:
    return dict(row)
