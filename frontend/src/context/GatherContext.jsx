import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { INITIAL_BOOKINGS, INITIAL_EVENTS, INITIAL_USERS } from "../data/mockData.js";
import { isEventStarted } from "../utils/format.js";

const GatherContext = createContext(null);

export function GatherProvider({ children }) {
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState(INITIAL_USERS[0]);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = "default") => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const login = useCallback(
    ({ email, roleHint }) => {
      const normalized = email.trim().toLowerCase();
      const existing = users.find((u) => u.email.toLowerCase() === normalized);
      if (existing) {
        setCurrentUser(existing);
        showToast(`Welcome back, ${existing.name.split(" ")[0]}.`);
        return existing;
      }
      const derivedName = normalized
        .split("@")[0]
        .replace(/[._-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const created = {
        id: `usr-${Date.now()}`,
        name: derivedName || "Guest Member",
        email: normalized,
        role: roleHint === "admin" || normalized.includes("admin") ? "admin" : "customer",
        city: "San Francisco",
        memberSince: "December 2026",
        bio: "Event enthusiast exploring local gatherings on gather.",
        newsletter: true,
      };
      setUsers((prev) => [...prev, created]);
      setCurrentUser(created);
      showToast(`Signed in as ${created.name}.`);
      return created;
    },
    [showToast, users],
  );

  const register = useCallback(
    ({ name, email, city }) => {
      const normalized = email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return { error: "An account with this email already exists." };
      }
      const newUser = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: normalized,
        role: "customer",
        city: city?.trim() || "San Francisco",
        memberSince: "December 2026",
        bio: "New member discovering live cultural experiences on gather.",
        newsletter: true,
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUser(newUser);
      showToast(`Welcome to gather., ${newUser.name.split(" ")[0]}.`);
      return { user: newUser };
    },
    [showToast, users],
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    showToast("You have been signed out.");
  }, [showToast]);

  const updateProfile = useCallback(
    (updates) => {
      if (!currentUser) return;
      const updated = { ...currentUser, ...updates };
      setCurrentUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast("Profile preferences saved.");
    },
    [currentUser, showToast],
  );

  const bookEvent = useCallback(
    ({ eventId, tickets, attendeeName, attendeeEmail, sectionName, seatLabels, unitPrice }) => {
      if (!currentUser) {
        return { error: "Please sign in to reserve tickets." };
      }
      const qty = Number(tickets);
      const target = events.find((ev) => ev.id === eventId);
      if (!target) return { error: "Event not found." };
      if (isEventStarted(target.eventDatetime)) {
        return { error: "This event has already started." };
      }
      if (!Number.isInteger(qty) || qty < 1) {
        return { error: "Select at least 1 ticket." };
      }
      if (qty > target.availableSeats) {
        return { error: `Only ${target.availableSeats} seats remain available.` };
      }

      const resolvedUnitPrice =
        typeof unitPrice === "number" && !Number.isNaN(unitPrice) ? unitPrice : target.ticketPrice;
      const bookingId = `BKG-${Math.floor(5000 + Math.random() * 4900)}`;
      const booking = {
        id: bookingId,
        userId: currentUser.id,
        eventId: target.id,
        tickets: qty,
        unitPrice: resolvedUnitPrice,
        totalPrice: Number((resolvedUnitPrice * qty).toFixed(2)),
        sectionName: sectionName || "General Admission",
        seatLabels: Array.isArray(seatLabels) && seatLabels.length ? seatLabels : null,
        bookingDatetime: new Date().toISOString(),
        status: "confirmed",
        attendeeName: attendeeName?.trim() || currentUser.name,
        attendeeEmail: attendeeEmail?.trim() || currentUser.email,
      };

      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === target.id
            ? { ...ev, availableSeats: ev.availableSeats - qty }
            : ev,
        ),
      );
      setBookings((prev) => [booking, ...prev]);
      showToast(`Confirmed ${qty} ${qty === 1 ? "ticket" : "tickets"} for ${target.name}.`);
      return { booking };
    },
    [currentUser, events, showToast],
  );

  const cancelBooking = useCallback(
    (bookingId) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target || target.status === "cancelled") return;
      const event = events.find((e) => e.id === target.eventId);
      if (event && isEventStarted(event.eventDatetime)) {
        showToast("Past events cannot be cancelled.");
        return;
      }

      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: "cancelled" } : b)),
      );
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === target.eventId
            ? { ...ev, availableSeats: ev.availableSeats + target.tickets }
            : ev,
        ),
      );
      showToast("Booking cancelled and seats restored.");
    },
    [bookings, events, showToast],
  );

  const createEvent = useCallback(
    (payload) => {
      const code = payload.eventCode.trim().toUpperCase();
      if (events.some((ev) => ev.eventCode.toUpperCase() === code)) {
        return { error: `Event code "${code}" is already in use.` };
      }
      const totalSeats = Number(payload.totalSeats);
      const created = {
        id: `evt-${Date.now()}`,
        eventCode: code,
        name: payload.name.trim(),
        description: payload.description.trim(),
        venue: payload.venue.trim(),
        city: payload.city?.trim() || "San Francisco",
        address: payload.address?.trim() || payload.venue.trim(),
        category: payload.category,
        eventDatetime: new Date(payload.eventDatetime).toISOString(),
        ticketPrice: Number(payload.ticketPrice),
        totalSeats,
        availableSeats: totalSeats,
        imageUrl: payload.imageUrl || "/images/event-conference.jpg",
        organizer: payload.organizer?.trim() || "gather. Curated",
        duration: payload.duration?.trim() || "2 hours",
        featured: Boolean(payload.featured),
        popular: false,
        recentlyAdded: true,
        highlights: [
          "Doors open 30 minutes prior to the scheduled start time.",
          "Digital ticket pass available immediately under My Tickets.",
        ],
      };
      setEvents((prev) => [created, ...prev]);
      showToast(`Published "${created.name}".`);
      return { event: created };
    },
    [events, showToast],
  );

  const updateEvent = useCallback(
    (eventId, payload) => {
      const code = payload.eventCode.trim().toUpperCase();
      if (events.some((ev) => ev.id !== eventId && ev.eventCode.toUpperCase() === code)) {
        return { error: `Event code "${code}" is already assigned to another event.` };
      }
      let updatedEvent = null;
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.id !== eventId) return ev;
          const nextTotal = Number(payload.totalSeats);
          const bookedCount = Math.max(0, ev.totalSeats - ev.availableSeats);
          const nextAvailable = Math.max(0, nextTotal - bookedCount);
          updatedEvent = {
            ...ev,
            eventCode: code,
            name: payload.name.trim(),
            description: payload.description.trim(),
            venue: payload.venue.trim(),
            city: payload.city?.trim() || ev.city,
            address: payload.address?.trim() || payload.venue.trim(),
            category: payload.category,
            eventDatetime: new Date(payload.eventDatetime).toISOString(),
            ticketPrice: Number(payload.ticketPrice),
            totalSeats: nextTotal,
            availableSeats:
              payload.availableSeats !== undefined
                ? Number(payload.availableSeats)
                : nextAvailable,
            imageUrl: payload.imageUrl || ev.imageUrl,
            organizer: payload.organizer?.trim() || ev.organizer,
            duration: payload.duration?.trim() || ev.duration,
            featured: Boolean(payload.featured),
          };
          return updatedEvent;
        }),
      );
      showToast(`Updated "${payload.name.trim()}".`);
      return { event: updatedEvent };
    },
    [events, showToast],
  );

  const deleteEvent = useCallback(
    (eventId) => {
      const target = events.find((e) => e.id === eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      showToast(target ? `Removed "${target.name}".` : "Event deleted.");
    },
    [events, showToast],
  );

  const addSeats = useCallback(
    (eventId, seatsToAdd) => {
      const count = Number(seatsToAdd);
      if (!Number.isInteger(count) || count < 1) {
        return { error: "Enter a whole number of seats (1 or more)." };
      }
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                totalSeats: ev.totalSeats + count,
                availableSeats: ev.availableSeats + count,
              }
            : ev,
        ),
      );
      showToast(`Added ${count} seat${count === 1 ? "" : "s"} to inventory.`);
      return { ok: true };
    },
    [showToast],
  );

  const userBookings = useMemo(() => {
    if (!currentUser) return [];
    return bookings
      .filter((b) => b.userId === currentUser.id)
      .map((b) => ({
        ...b,
        event: events.find((e) => e.id === b.eventId) || null,
      }));
  }, [bookings, currentUser, events]);

  const value = useMemo(
    () => ({
      events,
      bookings,
      userBookings,
      currentUser,
      toast,
      showToast,
      dismissToast,
      login,
      register,
      logout,
      updateProfile,
      bookEvent,
      cancelBooking,
      createEvent,
      updateEvent,
      deleteEvent,
      addSeats,
    }),
    [
      events,
      bookings,
      userBookings,
      currentUser,
      toast,
      showToast,
      dismissToast,
      login,
      register,
      logout,
      updateProfile,
      bookEvent,
      cancelBooking,
      createEvent,
      updateEvent,
      deleteEvent,
      addSeats,
    ],
  );

  return <GatherContext.Provider value={value}>{children}</GatherContext.Provider>;
}

export function useGather() {
  const ctx = useContext(GatherContext);
  if (!ctx) throw new Error("useGather must be used within GatherProvider");
  return ctx;
}
