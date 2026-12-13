import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Check, Clock, MapPin, Minus, Plus, Users } from "lucide-react";
import { useGather } from "../context/GatherContext.jsx";
import {
  formatCurrency,
  formatEventDateLong,
  formatEventTime,
  getAvailabilityStatus,
  isEventStarted,
} from "../utils/format.js";

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { events, currentUser } = useGather();

  const event = events.find((e) => e.id === id);
  const [quantity, setQuantity] = useState(1);

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-medium text-[#191919]">Event not found</h1>
        <p className="mt-2 text-sm text-[#77736E]">
          This listing may have been removed or the link is incorrect.
        </p>
        <Link
          to="/explore"
          className="mt-6 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6]"
        >
          Back to Explore Events
        </Link>
      </div>
    );
  }

  const started = isEventStarted(event.eventDatetime);
  const soldOut = event.availableSeats <= 0;
  const status = getAvailabilityStatus(event);
  const maxSelectable = Math.max(1, Math.min(10, event.availableSeats));
  const safeQuantity = Math.min(quantity, maxSelectable);
  const canBook = Boolean(currentUser) && !started && !soldOut;

  function handleProceed() {
    if (!currentUser) {
      navigate(`/login?redirect=${encodeURIComponent(`/book/${event.id}?qty=${safeQuantity}`)}`);
      return;
    }
    navigate(`/book/${event.id}?qty=${safeQuantity}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#77736E]">
        <Link to="/explore" className="inline-flex items-center gap-1 hover:text-[#191919]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Explore Events
        </Link>
        <span>/</span>
        <Link
          to={`/explore?category=${encodeURIComponent(event.category)}`}
          className="hover:text-[#191919]"
        >
          {event.category}
        </Link>
        <span>/</span>
        <span className="truncate text-[#191919]">{event.name}</span>
      </nav>

      {/* Large Hero Banner */}
      <div className="overflow-hidden rounded-md border border-[#E8E5DF] bg-[#F3F0EA]">
        <div className="aspect-[16/9] max-h-[480px] w-full overflow-hidden">
          <img
            src={event.imageUrl}
            alt={event.name}
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Editorial Body + Sticky Booking Sidebar */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium uppercase tracking-wider text-[#A65D43]">
              {event.category}
            </span>
            <span className="text-[#CFCAC0]">·</span>
            <span className="text-xs text-[#77736E]">Code {event.eventCode}</span>
            <span className="text-[#CFCAC0]">·</span>
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${status.tone}`}
            >
              {status.label}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-medium tracking-tight text-[#191919] sm:text-4xl">
            {event.name}
          </h1>
          <p className="mt-2 text-sm text-[#77736E]">Hosted by {event.organizer}</p>

          <div className="mt-8 border-t border-[#E8E5DF] pt-6">
            <h2 className="text-sm font-medium uppercase tracking-wider text-[#77736E]">
              About this gathering
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#191919]">{event.description}</p>
          </div>

          {event.highlights?.length > 0 && (
            <div className="mt-8 border-t border-[#E8E5DF] pt-6">
              <h2 className="text-sm font-medium uppercase tracking-wider text-[#77736E]">
                What to expect
              </h2>
              <ul className="mt-4 space-y-3">
                {event.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-[#191919]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#A65D43]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 rounded-md border border-[#E8E5DF] bg-white p-5">
            <h2 className="text-sm font-medium text-[#191919]">Venue &amp; Location</h2>
            <p className="mt-1.5 text-sm font-medium text-[#A65D43]">{event.venue}</p>
            <p className="mt-0.5 text-sm text-[#77736E]">{event.address}</p>
          </div>
        </div>

        {/* Right Sticky Booking Panel */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-md border border-[#E8E5DF] bg-white p-6">
            <div className="flex items-baseline justify-between border-b border-[#E8E5DF] pb-4">
              <div>
                <p className="text-xs text-[#77736E]">Ticket price</p>
                <p className="mt-0.5 text-2xl font-semibold text-[#191919]">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#77736E]">Availability</p>
                <p className="mt-0.5 text-sm font-medium text-[#191919]">
                  {event.availableSeats} / {event.totalSeats} seats
                </p>
              </div>
            </div>

            <dl className="mt-5 space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#77736E]" />
                <div>
                  <dt className="text-xs text-[#77736E]">Date</dt>
                  <dd className="font-medium text-[#191919]">
                    {formatEventDateLong(event.eventDatetime)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#77736E]" />
                <div>
                  <dt className="text-xs text-[#77736E]">Time &amp; Duration</dt>
                  <dd className="font-medium text-[#191919]">
                    {formatEventTime(event.eventDatetime)} · {event.duration}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#77736E]" />
                <div>
                  <dt className="text-xs text-[#77736E]">Venue</dt>
                  <dd className="font-medium text-[#191919]">
                    {event.venue}, {event.city}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#77736E]" />
                <div>
                  <dt className="text-xs text-[#77736E]">Capacity</dt>
                  <dd className="font-medium text-[#191919]">
                    Intimate group of {event.totalSeats} guests
                  </dd>
                </div>
              </div>
            </dl>

            {/* Ticket Quantity Selector */}
            <div className="mt-6 border-t border-[#E8E5DF] pt-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#191919]">Ticket quantity</span>
                <div className="inline-flex items-center rounded-md border border-[#E8E5DF] bg-[#FAF9F6]">
                  <button
                    type="button"
                    aria-label="Decrease ticket quantity"
                    disabled={started || soldOut || safeQuantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center text-[#191919] transition-colors hover:bg-[#F3F0EA] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span
                    aria-live="polite"
                    className="w-10 text-center text-sm font-medium text-[#191919]"
                  >
                    {soldOut ? 0 : safeQuantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase ticket quantity"
                    disabled={started || soldOut || safeQuantity >= maxSelectable}
                    onClick={() => setQuantity((q) => Math.min(maxSelectable, q + 1))}
                    className="flex h-9 w-9 items-center justify-center text-[#191919] transition-colors hover:bg-[#F3F0EA] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {!soldOut && !started && (
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-[#77736E]">
                    {safeQuantity} × {formatCurrency(event.ticketPrice)}
                  </span>
                  <span className="text-base font-semibold text-[#191919]">
                    {formatCurrency(event.ticketPrice * safeQuantity)}
                  </span>
                </div>
              )}

              {!currentUser ? (
                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-md bg-[#E8E5DF] py-3 text-sm font-medium text-[#77736E]"
                  >
                    Sign in required to book
                  </button>
                  <Link
                    to={`/login?redirect=${encodeURIComponent(`/book/${event.id}?qty=${safeQuantity}`)}`}
                    className="block w-full rounded-md bg-[#A65D43] py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#8E4D36]"
                  >
                    Sign In to Reserve
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    disabled={!canBook}
                    onClick={() => navigate(`/events/${event.id}/seats`)}
                    className="w-full rounded-md bg-[#A65D43] py-3 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36] disabled:cursor-not-allowed disabled:bg-[#E8E5DF] disabled:text-[#77736E]"
                  >
                    {started
                      ? "Event has already started"
                      : soldOut
                        ? "Sold out"
                        : "Select Seats on Map"}
                  </button>
                  {canBook && (
                    <button
                      type="button"
                      onClick={handleProceed}
                      className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] py-2.5 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F3F0EA]"
                    >
                      Quick Reserve ({safeQuantity} {safeQuantity === 1 ? "ticket" : "tickets"})
                    </button>
                  )}
                </div>
              )}

              <p className="mt-3 text-center text-xs text-[#77736E]">
                Free cancellation anytime prior to event start.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
