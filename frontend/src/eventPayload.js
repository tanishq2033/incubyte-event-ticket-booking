export function toEventPayload(draft) {
  const { id, ...event } = draft;
  return {
    ...event,
    starts_at: new Date(draft.starts_at).toISOString(),
    ticket_price: Number(draft.ticket_price),
    available_seats: Number(draft.available_seats),
  };
}
