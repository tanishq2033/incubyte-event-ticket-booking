import { Link, useParams } from "react-router-dom";
import { Calendar, CheckCircle2, MapPin, Ticket } from "lucide-react";
import { useGather } from "../context/GatherContext.jsx";
import {
  formatCurrency,
  formatEventDateLong,
  formatEventTime,
} from "../utils/format.js";

export default function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const { bookings, events } = useGather();

  const booking = bookings.find((b) => b.id === bookingId);
  const event = booking ? events.find((e) => e.id === booking.eventId) ?? booking.event : null;

  if (!booking || !event) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Booking record not found</h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Check your upcoming reservations inside My Tickets.
        </p>
        <Link
          to="/my-tickets"
          className="mt-6 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6]"
        >
          Go to My Tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="rounded-md border border-[#E8E5DF] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF4F0] text-[#3D6348]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#3D6348]">
              Booking {booking.status}
            </p>
            <h1 className="text-2xl font-medium tracking-tight text-[#191919]">
              You&apos;re going to {event.name}
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#77736E]">
          This reservation is saved under <strong className="text-[#191919]">{booking.attendeeEmail}</strong>.
          Present your booking reference at the venue entrance.
        </p>

        {/* Event Banner Preview */}
        <div className="mt-6 flex flex-col gap-4 rounded-md border border-[#E8E5DF] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center">
          <div className="h-24 w-full shrink-0 overflow-hidden rounded bg-[#F3F0EA] sm:w-32">
            <img
              src={event.imageUrl}
              alt={event.name}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#A65D43]">{event.category}</p>
            <h2 className="mt-0.5 text-base font-medium text-[#191919]">{event.name}</h2>
            <div className="mt-2 space-y-1 text-xs text-[#77736E]">
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {formatEventDateLong(event.eventDatetime)} · {formatEventTime(event.eventDatetime)}
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {event.venue}, {event.city}
              </p>
            </div>
          </div>
        </div>

        {/* Receipt Grid */}
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E8E5DF] pt-6 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-[#77736E]">Booking ID</dt>
            <dd className="mt-1 font-mono text-sm font-medium text-[#191919]">{booking.id}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#77736E]">Tickets</dt>
            <dd className="mt-1 text-sm font-medium text-[#191919]">
              {booking.tickets} {booking.tickets === 1 ? "seat" : "seats"}
              {booking.sectionName ? ` · ${booking.sectionName}` : ""}
              {booking.seatLabels?.length ? ` (${booking.seatLabels.join(", ")})` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#77736E]">Total amount</dt>
            <dd className="mt-1 text-sm font-semibold text-[#191919]">
              {formatCurrency(booking.totalPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#77736E]">Booking date</dt>
            <dd className="mt-1 text-sm text-[#191919]">
              {formatEventDateLong(booking.bookingDatetime)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#77736E]">Attendee</dt>
            <dd className="mt-1 text-sm text-[#191919]">{booking.attendeeName}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#77736E]">Status</dt>
            <dd className="mt-1 inline-flex items-center rounded border border-[#D6E5DB] bg-[#EEF4F0] px-2 py-0.5 text-xs font-medium capitalize text-[#3D6348]">
              {booking.status}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col gap-3 border-t border-[#E8E5DF] pt-6 sm:flex-row">
          <Link
            to="/my-tickets"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#333333]"
          >
            <Ticket className="h-4 w-4" />
            View My Tickets
          </Link>
          <Link
            to="/explore"
            className="inline-flex flex-1 items-center justify-center rounded-md border border-[#E8E5DF] bg-white px-5 py-2.5 text-sm font-medium text-[#191919] transition-colors hover:bg-[#FAF9F6]"
          >
            Explore More Events
          </Link>
        </div>
      </div>
    </div>
  );
}
