import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Calendar, Lock, MapPin, Minus, Plus } from "lucide-react";
import { useGather } from "../context/GatherContext.jsx";
import {
  formatCurrency,
  formatEventDateLong,
  formatEventTime,
  isEventStarted,
} from "../utils/format.js";

export default function BookingFlowPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { events, currentUser, bookEvent } = useGather();

  const event = events.find((e) => e.id === id);
  const initialQty = Math.max(1, Number(searchParams.get("qty")) || 1);
  const selectedSection = searchParams.get("section") || "";
  const seatsParam = searchParams.get("seats") || "";
  const selectedSeatLabels = seatsParam
    ? seatsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const effectiveUnitPrice = event?.ticketPrice || 0;

  const [quantity, setQuantity] = useState(initialQty);
  const [attendeeName, setAttendeeName] = useState(currentUser?.name || "");
  const [attendeeEmail, setAttendeeEmail] = useState(currentUser?.email || "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Event not found</h1>
        <Link
          to="/explore"
          className="mt-5 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6]"
        >
          Browse events
        </Link>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Sign in to complete your booking</h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Your tickets will be saved directly to your gather. account.
        </p>
        <Link
          to={`/login?redirect=${encodeURIComponent(`/book/${event.id}?qty=${quantity}`)}`}
          className="mt-6 inline-block rounded-md bg-[#A65D43] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#8E4D36]"
        >
          Sign In to Continue
        </Link>
      </div>
    );
  }

  const started = isEventStarted(event.eventDatetime);
  const maxSelectable = Math.max(1, Math.min(10, event.availableSeats));
  const safeQuantity = selectedSeatLabels.length > 0 ? selectedSeatLabels.length : Math.min(quantity, maxSelectable);
  const subtotal = effectiveUnitPrice * safeQuantity;
  const serviceFee = 0;
  const total = subtotal + serviceFee;

  async function handleConfirm(e) {
    e.preventDefault();
    setError("");
    if (!attendeeName.trim()) {
      setError("Please enter the primary attendee's name.");
      return;
    }
    if (!attendeeEmail.trim() || !attendeeEmail.includes("@")) {
      setError("Please enter a valid email address for your digital pass.");
      return;
    }

    setBusy(true);
    const result = await bookEvent({ eventId: event.id, tickets: safeQuantity });
    setBusy(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    navigate(`/bookings/${result.booking.id}/confirmation`);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        to={`/events/${event.id}`}
        className="inline-flex items-center gap-1.5 text-xs text-[#77736E] hover:text-[#191919]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to event details
      </Link>

      <div className="mt-4 border-b border-[#E8E5DF] pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
          Reservation
        </p>
        <h1 className="mt-1.5 text-2xl font-medium tracking-tight text-[#191919] sm:text-3xl">
          Review &amp; confirm your tickets
        </h1>
      </div>

      <form onSubmit={handleConfirm} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Ticket Selection & Attendee Details */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-md border border-[#E8E5DF] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-medium text-[#191919]">1. Ticket selection</h2>
              <Link
                to={`/events/${event.id}/seats?qty=${safeQuantity}`}
                className="text-xs font-medium text-[#A65D43] hover:underline"
              >
                {selectedSection ? "Change seats on map" : "Choose seats on map →"}
              </Link>
            </div>
            <p className="mt-1 text-xs text-[#77736E]">
              {event.availableSeats} seats currently remaining for this event.
            </p>

            <div className="mt-4 flex items-center justify-between rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#191919]">
                  {selectedSection || "General Admission"}
                </p>
                <p className="text-xs text-[#77736E]">
                  {formatCurrency(effectiveUnitPrice)} per ticket
                  {selectedSeatLabels.length > 0
                    ? ` · Seats: ${selectedSeatLabels.join(", ")}`
                    : ""}
                </p>
              </div>

              {selectedSeatLabels.length > 0 ? (
                <span className="rounded border border-[#E8E5DF] bg-white px-3 py-1.5 font-mono text-xs font-medium text-[#191919]">
                  {safeQuantity} {safeQuantity === 1 ? "seat" : "seats"}
                </span>
              ) : (
                <div className="inline-flex items-center rounded-md border border-[#E8E5DF] bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={safeQuantity <= 1 || started || event.availableSeats === 0}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center text-[#191919] hover:bg-[#FAF9F6] disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium text-[#191919]">
                    {event.availableSeats === 0 ? 0 : safeQuantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={safeQuantity >= maxSelectable || started || event.availableSeats === 0}
                    onClick={() => setQuantity((q) => Math.min(maxSelectable, q + 1))}
                    className="flex h-9 w-9 items-center justify-center text-[#191919] hover:bg-[#FAF9F6] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-md border border-[#E8E5DF] bg-white p-5 sm:p-6">
            <h2 className="text-base font-medium text-[#191919]">2. Attendee information</h2>
            <p className="mt-1 text-xs text-[#77736E]">
              Used for your entry pass and venue check-in list.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#191919]">Full name</span>
                <input
                  type="text"
                  required
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#191919]">
                  Email address
                </span>
                <input
                  type="email"
                  required
                  value={attendeeEmail}
                  onChange={(e) => setAttendeeEmail(e.target.value)}
                  className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
                />
              </label>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-medium text-[#191919]">
                Accessibility or seating note (optional)
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Let the organizer know if you have any seating or access requirements..."
                className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
              />
            </label>
          </section>

          <section className="rounded-md border border-[#E8E5DF] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium text-[#191919]">3. Reservation guarantee</h2>
              <span className="inline-flex items-center gap-1 text-xs text-[#77736E]">
                <Lock className="h-3.5 w-3.5" />
                UI Preview Mode
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#77736E]">
              No payment is collected for this reservation. Confirming immediately issues a
              sample booking pass and updates seat availability locally.
            </p>
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#9E3F2B]/30 bg-[#9E3F2B]/10 px-4 py-3 text-sm text-[#9E3F2B]"
            >
              {error}
            </div>
          )}
        </div>

        {/* Right Column: Booking Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-md border border-[#E8E5DF] bg-white p-6">
            <h2 className="text-sm font-medium uppercase tracking-wider text-[#77736E]">
              Booking summary
            </h2>

            <div className="mt-4 flex gap-3.5 border-b border-[#E8E5DF] pb-5">
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-[#F3F0EA]">
                <img
                  src={event.imageUrl}
                  alt={event.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#A65D43]">{event.category}</p>
                <h3 className="mt-0.5 line-clamp-2 text-sm font-medium text-[#191919]">
                  {event.name}
                </h3>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-b border-[#E8E5DF] pb-4 text-xs text-[#77736E]">
              <p className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {formatEventDateLong(event.eventDatetime)} ·{" "}
                  {formatEventTime(event.eventDatetime)}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {event.venue}, {event.city}
                </span>
              </p>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              {selectedSection && (
                <div className="flex justify-between text-[#77736E]">
                  <dt>Section &amp; Seats</dt>
                  <dd className="text-right font-medium text-[#191919]">
                    {selectedSection}
                    {selectedSeatLabels.length > 0 ? ` (${selectedSeatLabels.join(", ")})` : ""}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-[#77736E]">
                <dt>
                  Tickets ({safeQuantity} × {formatCurrency(effectiveUnitPrice)})
                </dt>
                <dd className="text-[#191919]">{formatCurrency(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-[#77736E]">
                <dt>Platform fee</dt>
                <dd className="text-[#191919]">Included</dd>
              </div>
              <div className="flex justify-between border-t border-[#E8E5DF] pt-3 text-base font-semibold text-[#191919]">
                <dt>Total amount</dt>
                <dd>{formatCurrency(total)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={busy || started || event.availableSeats === 0}
              className="mt-6 w-full rounded-md bg-[#A65D43] py-3 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36] disabled:cursor-not-allowed disabled:bg-[#E8E5DF] disabled:text-[#77736E]"
            >
              Confirm Reservation
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
