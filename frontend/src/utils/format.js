export function formatCurrency(amount) {
  if (Number(amount) === 0) return "Free";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatEventDate(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatEventDateLong(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatEventTime(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatDateTimeInput(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function isEventStarted(isoString, now = Date.now()) {
  return new Date(isoString).getTime() <= now;
}

export function getAvailabilityStatus(event) {
  if (isEventStarted(event.eventDatetime)) {
    return {
      key: "past",
      label: "Event Ended",
      tone: "text-[#77736E] bg-[#F3F0EA] border-[#E8E5DF]",
    };
  }
  if (event.availableSeats === 0) {
    return {
      key: "sold_out",
      label: "Sold Out",
      tone: "text-[#8E4D36] bg-[#A65D43]/10 border-[#A65D43]/25",
    };
  }
  if (event.availableSeats <= 8) {
    return {
      key: "low",
      label: `Only ${event.availableSeats} left`,
      tone: "text-[#9A5B25] bg-[#FDF6EC] border-[#F2DFC2]",
    };
  }
  return {
    key: "available",
    label: `${event.availableSeats} seats available`,
    tone: "text-[#3D6348] bg-[#EEF4F0] border-[#D6E5DB]",
  };
}
