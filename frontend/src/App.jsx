import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatDateTimeLocal } from "./dateTime.js";
import { toEventPayload } from "./eventPayload.js";
import { formatDate, isStarted, money } from "./format.js";
import { apiRequest } from "./api.js";

const EMPTY_EVENT = {
  event_code: "",
  name: "",
  venue: "",
  category: "",
  date_time: "",
  ticket_price: "",
  seats_available: "",
};

function App() {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("gather-session")) || null;
    } catch {
      return null;
    }
  });
  const [screen, setScreen] = useState("events");
  const [authMode, setAuthMode] = useState("login");
  const [events, setEvents] = useState([]);
  const [allEvents, setAllEvents] = useState([]);
  const eventRequestId = useRef(0);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState({
    name: "",
    venue: "",
    category: "",
    start_date: "",
    end_date: "",
    min_price: "",
    max_price: "",
  });
  const [quantities, setQuantities] = useState({});
  const [eventDraft, setEventDraft] = useState(EMPTY_EVENT);
  const [editingId, setEditingId] = useState(null);
  const [originalDraft, setOriginalDraft] = useState(null);
  const [seatAdds, setSeatAdds] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const starts = [...events, ...bookings]
      .map((item) => new Date(item.date_time ?? item.starts_at).getTime())
      .filter((timestamp) => timestamp > Date.now());
    if (!starts.length) return;

    const nextStart = Math.min(...starts);
    const delay = Math.min(60_000, Math.max(1, nextStart - Date.now() + 1));
    const timer = window.setTimeout(() => setNow(Date.now()), delay);
    return () => window.clearTimeout(timer);
  }, [events, bookings, now]);

  const notify = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3800);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem("gather-session");
    setSession(null);
    eventRequestId.current += 1;
    setEvents([]);
    setAllEvents([]);
    setBookings([]);
    setScreen("events");
    setAuthMode("login");
    setEditingId(null);
    setEventDraft(EMPTY_EVENT);
  }, []);

  const request = useCallback(async (path, options) => {
    try {
      return await apiRequest(path, options);
    } catch (error) {
      if (error.status === 401 && options.token && options.token === session?.access_token) {
        signOut();
      }
      throw error;
    }
  }, [session?.access_token, signOut]);

  const loadEvents = useCallback(async () => {
    if (!session?.access_token) return;
    const requestId = ++eventRequestId.current;
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value !== ""),
    );
    const hasFilters = params.size > 0;
    try {
      const options = { token: session.access_token };
      const upcoming = request("/api/events", options);
      const filtered = hasFilters ? request(`/api/events/search?${params}`, options) : upcoming;
      const [all, matching] = await Promise.all([upcoming, filtered]);
      if (requestId !== eventRequestId.current) return;
      setAllEvents(all);
      setEvents(matching);
    } catch (error) {
      if (requestId === eventRequestId.current) notify(error.message);
    }
  }, [filters, notify, request, session?.access_token]);

  const loadBookings = useCallback(async () => {
    if (!session?.access_token) return;
    try {
      setBookings(await request("/api/bookings/me", { token: session.access_token }));
    } catch (error) {
      notify(error.message);
    }
  }, [notify, request, session?.access_token]);

  useEffect(() => {
    if (session?.access_token) loadEvents();
  }, [loadEvents, session?.access_token]);

  useEffect(() => {
    if (screen === "bookings") loadBookings();
  }, [loadBookings, screen]);

  const categories = useMemo(
    () => [...new Set(allEvents.map((event) => event.category))].sort(),
    [allEvents],
  );

  function saveSession(value) {
    localStorage.setItem("gather-session", JSON.stringify(value));
    setSession(value);
    setScreen("events");
    notify(`Welcome ${value.email}`);
  }

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const value = await request(`/api/auth/${authMode === "login" ? "login" : "register"}`, {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      saveSession(value);
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function book(eventId) {
    const tickets = Number(quantities[eventId] || 1);
    setBusy(true);
    try {
      const result = await request(`/api/events/${eventId}/book`, {
        method: "POST",
        token: session.access_token,
        body: JSON.stringify({ tickets }),
      });
      notify(`${result.tickets} ticket${result.tickets === 1 ? "" : "s"} booked.`);
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelBooking(bookingId) {
    setBusy(true);
    try {
      await request(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        token: session.access_token,
      });
      notify("Booking cancelled. Your seats are back on sale.");
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(event) {
    setScreen("admin");
    setEditingId(event.id);
    const draft = { ...event, date_time: formatDateTimeLocal(event.date_time) };
    setEventDraft(draft);
    setOriginalDraft(draft);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveEvent(event) {
    event.preventDefault();
    setBusy(true);
    try {
      let payload = toEventPayload(eventDraft);
      if (editingId) {
        const original = toEventPayload(originalDraft);
        payload = Object.fromEntries(
          Object.entries(payload).filter(([field, value]) => value !== original[field]),
        );
        if (Object.keys(payload).length === 0) {
          notify("No changes to save.");
          return;
        }
      }
      await request(editingId ? `/api/events/${editingId}` : "/api/events", {
        method: editingId ? "PUT" : "POST",
        token: session.access_token,
        body: JSON.stringify(payload),
      });
      setEventDraft(EMPTY_EVENT);
      setEditingId(null);
      notify(editingId ? "Event updated." : "Event is live.");
      await loadEvents();
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteEvent(eventId) {
    if (!window.confirm("Delete this event? This cannot be undone.")) return;
    try {
      await request(`/api/events/${eventId}`, {
        method: "DELETE",
        token: session.access_token,
      });
      notify("Event removed.");
      await loadEvents();
    } catch (error) {
      notify(error.message);
    }
  }

  async function addSeats(eventId) {
    const seats = Number(seatAdds[eventId]);
    if (!Number.isInteger(seats) || seats < 1) {
      notify("Enter a whole number of at least one seat.");
      return;
    }
    try {
      await request(`/api/events/${eventId}/add-seats`, {
        method: "POST",
        token: session.access_token,
        body: JSON.stringify({ seats }),
      });
      setSeatAdds((current) => ({ ...current, [eventId]: "" }));
      notify(`${seats} seats added.`);
      await loadEvents();
    } catch (error) {
      notify(error.message);
    }
  }

  if (!session) {
    return (
      <main className="auth-page">
        <div className="auth-decoration decor-one" />
        <div className="auth-decoration decor-two" />
        <header className="brand auth-brand"><span className="brand-mark">g</span> gather<span className="brand-dot">.</span></header>
        <section className="auth-card">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT GREAT NIGHT STARTS HERE</div>
          <h1>{authMode === "login" ? <>Find your<br /><em>people.</em></> : <>Make room<br />for <em>memories.</em></>}</h1>
          <p className="auth-copy">The best moments happen together. Discover events that make you feel something.</p>
          <form onSubmit={submitAuth} className="auth-form">
            <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
            <label>Password<input name="password" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength="8" placeholder="At least 8 characters" required /></label>
            <button className="button button-primary auth-submit" disabled={busy}>
              {busy ? "One moment..." : authMode === "login" ? "Sign in" : "Create account"} <span>↗</span>
            </button>
          </form>
          <p className="auth-toggle">
            {authMode === "login" ? "New around here?" : "Already have an account?"}
            <button onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>
              {authMode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
          <div className="auth-foot"><span>✳</span> GOOD PLANS. GREAT PEOPLE.</div>
        </section>
        {notice && <div className="toast">{notice}</div>}
      </main>
    );
  }

  const admin = session.role === "admin";
  return (
    <div className="app-shell min-h-screen bg-[#f5f4ee] text-[#171913]">
      <header className="topbar">
        <button className="brand" onClick={() => setScreen("events")}><span className="brand-mark">g</span> gather<span className="brand-dot">.</span></button>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={screen === "events" ? "nav-link active" : "nav-link"} onClick={() => setScreen("events")}>Discover</button>
          <button className={screen === "bookings" ? "nav-link active" : "nav-link"} onClick={() => setScreen("bookings")}>My bookings</button>
          {admin && <button className={screen === "admin" ? "nav-link active" : "nav-link"} onClick={() => setScreen("admin")}>Manage events <span className="admin-pill">ADMIN</span></button>}
        </nav>
        <div className="account-area">
          <span className="account-avatar">{session.email.slice(0, 1).toUpperCase()}</span>
          <span className="account-email">{session.email}</span>
          <button className="sign-out" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <main>
        {screen === "events" && <>
          <section className="hero">
            <div className="hero-content">
              <div className="eyebrow"><span className="eyebrow-line" /> MAKE A PLAN, MAKE A MEMORY</div>
              <h1>Out there is<br />where it <em>happens.</em></h1>
              <p>Find your next favourite thing. Good music, new faces, stories you’ll tell later.</p>
              <a className="hero-scroll" href="#discover"><span className="scroll-circle">↓</span> FIND YOUR NEXT EVENT</a>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-sun" />
              <div className="art-ribbon ribbon-one" />
              <div className="art-ribbon ribbon-two" />
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="art-caption"><span>LIVE A LITTLE</span><strong>✳</strong><span>2025 — FOREVER</span></div>
              <div className="art-number">01</div>
            </div>
          </section>
          <section id="discover" className="discover-section">
            <div className="section-heading">
              <div><div className="eyebrow"><span className="eyebrow-line" /> THE GOOD STUFF</div><h2>Find your <em>thing.</em></h2></div>
              <p className="event-count">{events.length.toString().padStart(2, "0")} EVENTS TO EXPLORE <span>↘</span></p>
            </div>
            <div className="filter-panel">
              <label className="search-field"><span>⌕</span><input aria-label="Search event name" placeholder="Search event name..." value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} /></label>
              <label className="venue-filter"><span>At</span><input aria-label="Search venue" placeholder="Venue" value={filters.venue} onChange={(e) => setFilters({ ...filters, venue: e.target.value })} /></label>
              <select aria-label="Category" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                <option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}
              </select>
              <label className="date-filter"><span>From</span><input aria-label="From date" type="date" value={filters.start_date} onChange={(e) => setFilters({ ...filters, start_date: e.target.value })} /></label>
              <label className="date-filter"><span>To</span><input aria-label="To date" type="date" value={filters.end_date} onChange={(e) => setFilters({ ...filters, end_date: e.target.value })} /></label>
              <div className="price-filter"><span>$</span><input aria-label="Minimum price" type="number" min="0" placeholder="Min" value={filters.min_price} onChange={(e) => setFilters({ ...filters, min_price: e.target.value })} /><i>—</i><input aria-label="Maximum price" type="number" min="0" placeholder="Max" value={filters.max_price} onChange={(e) => setFilters({ ...filters, max_price: e.target.value })} /></div>
              <button className="clear-filters" onClick={() => setFilters({ name: "", venue: "", category: "", start_date: "", end_date: "", min_price: "", max_price: "" })}>Clear <span>↺</span></button>
            </div>
            {events.length ? <div className="event-grid">
              {events.map((event, index) => {
                const unavailable = event.seats_available < 1 || isStarted(event.date_time, now);
                return <article className="event-card" key={event.id}>
                  <div className={`event-poster poster-${index % 4}`}>
                    <span className="poster-category">{event.category}</span>
                    <span className="poster-index">G / {String(index + 1).padStart(2, "0")}</span>
                    <span className="poster-glyph">{["✳", "◒", "✦", "◉"][index % 4]}</span>
                    <div className="poster-date">{new Date(event.date_time).toLocaleDateString("en", { month: "short", day: "numeric" })}<b>{new Date(event.date_time).getFullYear()}</b></div>
                  </div>
                  <div className="event-card-body">
                    <div className="event-meta"><span>{event.venue}</span><span>{event.seats_available} SEATS LEFT</span></div>
                    <h3>{event.name}</h3>
                    <p className="event-date">{formatDate(event.date_time)}</p>
                    <div className="event-card-bottom">
                      <strong>{money(event.ticket_price)}<small> / ticket</small></strong>
                      <div className="booking-controls">
                        <input aria-label={`Tickets for ${event.name}`} type="number" min="1" max={event.seats_available} value={quantities[event.id] || 1} disabled={unavailable} onChange={(e) => setQuantities({ ...quantities, [event.id]: e.target.value })} />
                        <button className="button button-dark" disabled={busy || unavailable} onClick={() => book(event.id)}>{unavailable ? (event.seats_available < 1 ? "Sold out" : "Started") : "Book"} <span>↗</span></button>
                      </div>
                    </div>
                    {admin && <div className="admin-card-actions">
                      <button onClick={() => startEdit(event)}>Edit</button><button onClick={() => deleteEvent(event.id)}>Delete</button>
                      <input aria-label={`Seats to add for ${event.name}`} type="number" min="1" placeholder="+ seats" value={seatAdds[event.id] || ""} onChange={(e) => setSeatAdds({ ...seatAdds, [event.id]: e.target.value })} />
                      <button onClick={() => addSeats(event.id)}>Add</button>
                    </div>}
                  </div>
                </article>;
              })}
            </div> : <div className="empty-state"><span>✳</span><h3>No events match just yet.</h3><p>Try clearing a filter, or check back soon for something good.</p></div>}
          </section>
        </>}

        {screen === "bookings" && <section className="content-page">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR PLANS</div><div className="section-heading page-heading"><h2>My <em>bookings.</em></h2><p>{bookings.length.toString().padStart(2, "0")} RESERVATIONS</p></div>
          {bookings.length ? <div className="booking-list">{bookings.map((booking) => {
            const canCancel = booking.status === "confirmed" && !isStarted(booking.starts_at, now);
            return <article className="booking-row" key={booking.id}>
              <div className="booking-date-block"><span>{new Date(booking.starts_at).toLocaleDateString("en", { month: "short" })}</span><strong>{new Date(booking.starts_at).getDate()}</strong></div>
              <div className="booking-info"><span className="eyebrow">{booking.event_code}</span><h3>{booking.event_name}</h3><p>{booking.venue} · {formatDate(booking.starts_at)}</p></div>
              <div className="booking-summary"><span>{booking.tickets} TICKET{booking.tickets === 1 ? "" : "S"}</span><strong>{money(booking.total_price)}</strong></div>
              <span className={`status-badge ${booking.status}`}>{booking.status}</span>
              {canCancel && <button className="button button-outline" disabled={busy} onClick={() => cancelBooking(booking.id)}>Cancel booking</button>}
            </article>;
          })}</div> : <div className="empty-state"><span>✳</span><h3>Your next great night is waiting.</h3><p>Book something you love and it’ll show up here.</p><button className="button button-dark" onClick={() => setScreen("events")}>Explore events ↗</button></div>}
        </section>}

        {screen === "admin" && admin && <section className="content-page admin-page">
          <div className="eyebrow"><span className="eyebrow-line" /> THE BACKSTAGE</div>
          <div className="section-heading page-heading"><h2>{editingId ? "Edit the " : "Put it "}<em>{editingId ? "details." : "word out."}</em></h2><p>ADMIN STUDIO · {allEvents.length} UPCOMING</p></div>
          <form className="event-form" onSubmit={saveEvent}>
            <label>Event name<input required value={eventDraft.name} onChange={(e) => setEventDraft({ ...eventDraft, name: e.target.value })} placeholder="A night to remember" /></label>
            <label>Event code<input required value={eventDraft.event_code} onChange={(e) => setEventDraft({ ...eventDraft, event_code: e.target.value })} placeholder="EVT-001" /></label>
            <label>Venue<input required value={eventDraft.venue} onChange={(e) => setEventDraft({ ...eventDraft, venue: e.target.value })} placeholder="Where it happens" /></label>
            <label>Category<input required value={eventDraft.category} onChange={(e) => setEventDraft({ ...eventDraft, category: e.target.value })} placeholder="Music, Food, Art..." /></label>
            <label>Date & time<input required type="datetime-local" value={eventDraft.date_time} onChange={(e) => setEventDraft({ ...eventDraft, date_time: e.target.value })} /></label>
            <label>Price per ticket<input required type="number" min="0" step="0.01" value={eventDraft.ticket_price} onChange={(e) => setEventDraft({ ...eventDraft, ticket_price: e.target.value })} placeholder="0.00" /></label>
            <label>Available seats<input required type="number" min="0" step="1" value={eventDraft.seats_available} onChange={(e) => setEventDraft({ ...eventDraft, seats_available: e.target.value })} placeholder="120" /></label>
            <div className="event-form-actions"><button className="button button-primary" disabled={busy}>{editingId ? "Save changes" : "Publish event"} <span>↗</span></button>{editingId && <button type="button" className="button button-outline" onClick={() => { setEditingId(null); setEventDraft(EMPTY_EVENT); }}>Discard</button>}</div>
          </form>
          <div className="admin-event-list"><h3>Upcoming events <span>{allEvents.length}</span></h3>{allEvents.map((event) => <div key={event.id} className="admin-event-row"><div><strong>{event.name}</strong><span>{event.event_code} · {event.seats_available} seats</span></div><div><button onClick={() => startEdit(event)}>Edit</button><button onClick={() => deleteEvent(event.id)}>Delete</button></div></div>)}</div>
        </section>}
      </main>
      <footer className="site-footer"><span className="brand"><span className="brand-mark">g</span> gather<span className="brand-dot">.</span></span><span>GOOD PLANS. GREAT PEOPLE. ✳</span><span>MADE FOR SHOWING UP.</span></footer>
      {notice && <div className="toast">{notice}<button onClick={() => setNotice("")}>×</button></div>}
    </div>
  );
}

export default App;
