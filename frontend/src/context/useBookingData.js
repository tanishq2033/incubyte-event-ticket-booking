import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import { bookingFromApi, eventFromApi, eventToApi } from "../bookingData.js";

function updateList(records, record) {
  const exists = records.some(item => item.id === record.id);
  return exists ? records.map(item => item.id === record.id ? record : item) : [record, ...records];
}

export function useBookingData(session, showToast, expireSession) {
  const token = session?.accessToken;
  const user = session?.user;
  const [catalog, setCatalog] = useState([]);
  const [reservations, setReservations] = useState([]);

  const request = useCallback(async (path, options = {}) => {
    try {
      return await apiRequest(path, { ...options, token });
    } catch (error) {
      if (error.status === 401 && token) expireSession(token);
      throw error;
    }
  }, [expireSession, token]);

  useEffect(() => {
    setCatalog([]);
    setReservations([]);
    if (!token) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([request("/api/events", options), request("/api/bookings/me", options)])
      .then(([eventRows, bookingRows]) => {
        if (controller.signal.aborted) return;
        setCatalog(eventRows);
        setReservations(bookingRows);
      }).catch(error => {
        if (!controller.signal.aborted) showToast(error.message, "error");
      });
    return () => controller.abort();
  }, [request, showToast, token]);

  function write(path, method, values) {
    return request(path, { method, body: values === undefined ? undefined : JSON.stringify(values) });
  }

  async function mutate(action) {
    try {
      return await action();
    } catch (error) {
      return { error: error.message };
    }
  }

  function saveEvent(form, id, originalForm) {
    return mutate(async () => {
      const next = eventToApi(form);
      const previous = id ? eventToApi(originalForm) : null;
      const changes = previous ? Object.fromEntries(
        Object.entries(next).filter(([key, value]) => value !== previous[key]),
      ) : next;
      if (id && Object.keys(changes).length === 0) return { ok: true };
      const row = await write(id ? `/api/events/${id}` : "/api/events", id ? "PUT" : "POST", changes);
      setCatalog(records => updateList(records, row));
      showToast(id ? "Event updated." : "Event published.");
      return { event: eventFromApi(row) };
    });
  }

  async function adjustBooking(path, values, message) {
    return mutate(async () => {
      const row = await write(path, "POST", values);
      setReservations(records => updateList(records, row));
      try {
        setCatalog(await request("/api/events"));
      } catch (error) {
        showToast(error.message, "error");
        return { booking: bookingFromApi(row, user) };
      }
      showToast(message);
      return { booking: bookingFromApi(row, user) };
    });
  }

  const events = catalog.map(eventFromApi);
  const bookings = user ? reservations.map(row => {
    const booking = bookingFromApi(row, user);
    return { ...booking, event: events.find(item => item.id === booking.eventId) ?? booking.event };
  }) : [];

  return {
    events,
    bookings,
    searchEvents: request,
    createEvent: form => saveEvent(form),
    updateEvent: (id, form, original) => saveEvent(form, id, original),
    deleteEvent: id => mutate(async () => {
      await write(`/api/events/${id}`, "DELETE");
      setCatalog(records => records.filter(row => String(row.id) !== id));
      showToast("Event deleted.");
      return { ok: true };
    }),
    addSeats: (id, seats) => mutate(async () => {
      const row = await write(`/api/events/${id}/add-seats`, "POST", { seats });
      setCatalog(records => updateList(records, row));
      showToast("Seats added.");
      return { ok: true };
    }),
    bookEvent: ({ eventId, tickets }) => adjustBooking(
      `/api/events/${eventId}/book`, { tickets }, "Booking confirmed.",
    ),
    cancelBooking: id => adjustBooking(
      `/api/bookings/${id}/cancel`, undefined, "Booking cancelled and seats restored.",
    ),
  };
}
