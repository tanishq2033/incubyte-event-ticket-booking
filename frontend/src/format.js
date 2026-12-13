export function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function isStarted(value, now = Date.now()) {
  return new Date(value).getTime() <= now;
}

export function money(value) {
  return new Intl.NumberFormat("en", { style: "currency", currency: "USD" }).format(value);
}
