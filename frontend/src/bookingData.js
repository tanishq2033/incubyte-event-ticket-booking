const imageByCategory = {
  Music: "event-jazz.jpg",
  Workshops: "event-workshop.jpg",
  Sports: "event-sports.jpg",
  Theatre: "event-theatre.jpg",
};

export function eventFromApi(row) {
  return {
    id: String(row.id),
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    eventDatetime: row.date_time ?? row.starts_at,
    ticketPrice: row.ticket_price,
    availableSeats: row.seats_available ?? row.available_seats,
    imageUrl: "/images/" + (imageByCategory[row.category] ?? "event-conference.jpg"),
    city: "",
    address: row.venue,
    description: "",
    organizer: "",
    duration: "",
    highlights: [],
  };
}

export function bookingFromApi(row, user) {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    tickets: row.tickets,
    unitPrice: row.total_price / row.tickets,
    totalPrice: row.total_price,
    status: row.status,
    bookingDatetime: row.created_at,
    attendeeName: user.name,
    attendeeEmail: user.email,
    sectionName: "General Admission",
    event: eventFromApi({
      id: row.event_id,
      event_code: row.event_code,
      name: row.event_name,
      venue: row.venue,
      starts_at: row.starts_at,
      category: "",
    }),
  };
}

export function eventToApi(form) {
  return {
    event_code: form.eventCode.trim(),
    name: form.name.trim(),
    venue: form.venue.trim(),
    category: form.category,
    date_time: new Date(form.eventDatetime).toISOString(),
    ticket_price: Number(form.ticketPrice),
    seats_available: Number(form.totalSeats),
  };
}
