export function toEventPayload(draft) {
  const { id, starts_at, available_seats, ...event } = draft;
  const values = {
    ...event,
    ticket_price: Number(draft.ticket_price),
  };
  if ("date_time" in draft) {
    return {
      ...values,
      date_time: new Date(draft.date_time).toISOString(),
      seats_available: Number(draft.seats_available),
    };
  }
  return {
    ...values,
    starts_at: new Date(starts_at).toISOString(),
    available_seats: Number(available_seats),
  };
}

export function toEventUpdate(draft, originalDraft) {
  const original = toEventPayload(originalDraft);
  return Object.fromEntries(
    Object.entries(toEventPayload(draft)).filter(([field, value]) => value !== original[field]),
  );
}
