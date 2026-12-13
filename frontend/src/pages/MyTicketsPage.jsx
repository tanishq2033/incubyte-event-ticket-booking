import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, Ticket, X } from "lucide-react";
import { useGather } from "../context/GatherContext.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import {
  formatCurrency,
  formatEventDate,
  formatEventDateLong,
  formatEventTime,
  isEventStarted,
} from "../utils/format.js";

const TABS = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
  { id: "cancelled", label: "Cancelled" },
];

export default function MyTicketsPage() {
  const { currentUser, userBookings, cancelBooking, showToast } = useGather();
  const [activeTab, setActiveTab] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const categorized = useMemo(() => {
    const upcoming = [];
    const past = [];
    const cancelled = [];

    userBookings.forEach((b) => {
      if (b.status === "cancelled") {
        cancelled.push(b);
      } else if (b.event && isEventStarted(b.event.eventDatetime)) {
        past.push(b);
      } else {
        upcoming.push(b);
      }
    });

    return { all: userBookings, upcoming, past, cancelled };
  }, [userBookings]);

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <Ticket className="mx-auto h-8 w-8 text-[#A65D43]" />
        <h1 className="mt-4 text-2xl font-medium text-[#191919]">Sign in to view your tickets</h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Access upcoming passes, past event receipts, and manage cancellations.
        </p>
        <Link
          to="/login?redirect=/my-tickets"
          className="mt-6 inline-block rounded-md bg-[#A65D43] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#8E4D36]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const visibleBookings = categorized[activeTab] || [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="border-b border-[#E8E5DF] pb-6">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
          Account Passes
        </p>
        <h1 className="mt-1.5 text-3xl font-medium tracking-tight text-[#191919]">
          My Tickets
        </h1>
        <p className="mt-1 text-sm text-[#77736E]">
          Manage upcoming reservations, view pass details, or cancel eligible bookings.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E8E5DF] pb-4" role="tablist">
        {TABS.map((tab) => {
          const count = categorized[tab.id].length;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-[#191919] text-[#FAF9F6]"
                  : "border border-[#E8E5DF] bg-white text-[#77736E] hover:text-[#191919]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-xs ${active ? "text-[#CFCAC0]" : "text-[#9B968F]"}`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bookings List */}
      {visibleBookings.length > 0 ? (
        <div className="mt-6 space-y-4">
          {visibleBookings.map((booking) => {
            const event = booking.event;
            const started = event ? isEventStarted(event.eventDatetime) : true;
            const isCancelled = booking.status === "cancelled";
            const canCancel = !isCancelled && !started;

            const badge = isCancelled
              ? {
                  label: "Cancelled",
                  cls: "border-[#E8E5DF] bg-[#F3F0EA] text-[#77736E]",
                }
              : started
                ? {
                    label: "Past Event",
                    cls: "border-[#E8E5DF] bg-[#FAF9F6] text-[#77736E]",
                  }
                : {
                    label: "Confirmed",
                    cls: "border-[#D6E5DB] bg-[#EEF4F0] text-[#3D6348]",
                  };

            return (
              <article
                key={booking.id}
                className="flex flex-col gap-5 rounded-md border border-[#E8E5DF] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {event && (
                    <Link
                      to={`/events/${event.id}`}
                      className="h-24 w-full shrink-0 overflow-hidden rounded bg-[#F3F0EA] sm:w-32"
                    >
                      <img
                        src={event.imageUrl}
                        alt={event.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-[#77736E]">{booking.id}</span>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <h2 className="mt-1.5 text-base font-medium text-[#191919]">
                      {event ? (
                        <Link to={`/events/${event.id}`} className="hover:text-[#A65D43]">
                          {event.name}
                        </Link>
                      ) : (
                        "Event removed"
                      )}
                    </h2>

                    {event && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#77736E]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatEventDate(event.eventDatetime)} ·{" "}
                          {formatEventTime(event.eventDatetime)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {event.venue}, {event.city}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E8E5DF] pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-semibold text-[#191919]">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                    <p className="text-xs text-[#77736E]">
                      {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
                      {booking.sectionName ? ` · ${booking.sectionName}` : ""}
                    </p>
                    {booking.seatLabels?.length > 0 && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#77736E]">
                        Seats {booking.seatLabels.join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(booking)}
                      className="rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#191919] transition-colors hover:bg-[#F3F0EA]"
                    >
                      View Details
                    </button>

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="rounded-md border border-[#E8E5DF] bg-white px-3.5 py-2 text-xs font-medium text-[#9E3F2B] transition-colors hover:border-[#9E3F2B]/40 hover:bg-[#9E3F2B]/5"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-md border border-[#E8E5DF] bg-white px-6 py-16 text-center">
          <Ticket className="mx-auto h-7 w-7 text-[#A65D43]" />
          <h2 className="mt-4 text-lg font-medium text-[#191919]">
            No {activeTab === "all" ? "" : activeTab} bookings yet
          </h2>
          <p className="mt-1.5 text-sm text-[#77736E]">
            When you reserve a seat for a gathering, your digital pass will appear here.
          </p>
          <Link
            to="/explore"
            className="mt-6 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#333333]"
          >
            Explore Events
          </Link>
        </div>
      )}

      {/* Ticket Details Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-detail-title"
        >
          <div className="w-full max-w-md rounded-md border border-[#E8E5DF] bg-[#FAF9F6] p-6 shadow-md">
            <div className="flex items-start justify-between gap-4 border-b border-[#E8E5DF] pb-4">
              <div>
                <p className="font-mono text-xs text-[#A65D43]">{selectedBooking.id}</p>
                <h2 id="ticket-detail-title" className="mt-1 text-lg font-medium text-[#191919]">
                  {selectedBooking.event?.name || "Event Details"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close ticket details"
                className="rounded p-1 text-[#77736E] hover:bg-[#F3F0EA] hover:text-[#191919]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              {selectedBooking.event && (
                <>
                  <div className="flex justify-between">
                    <dt className="text-[#77736E]">Date &amp; Time</dt>
                    <dd className="text-right font-medium text-[#191919]">
                      {formatEventDateLong(selectedBooking.event.eventDatetime)}
                      <br />
                      <span className="text-xs font-normal text-[#77736E]">
                        {formatEventTime(selectedBooking.event.eventDatetime)}
                      </span>
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#77736E]">Venue</dt>
                    <dd className="text-right text-[#191919]">
                      {selectedBooking.event.venue}, {selectedBooking.event.city}
                    </dd>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-[#E8E5DF] pt-3">
                <dt className="text-[#77736E]">Attendee</dt>
                <dd className="text-[#191919]">{selectedBooking.attendeeName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#77736E]">Tickets reserved</dt>
                <dd className="font-medium text-[#191919]">
                  {selectedBooking.tickets}
                  {selectedBooking.sectionName ? ` · ${selectedBooking.sectionName}` : ""}
                </dd>
              </div>
              {selectedBooking.seatLabels?.length > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[#77736E]">Assigned seats</dt>
                  <dd className="font-mono text-xs font-medium text-[#191919]">
                    {selectedBooking.seatLabels.join(", ")}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#77736E]">Total paid</dt>
                <dd className="font-semibold text-[#191919]">
                  {formatCurrency(selectedBooking.totalPrice)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#77736E]">Booked on</dt>
                <dd className="text-[#191919]">
                  {formatEventDateLong(selectedBooking.bookingDatetime)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#77736E]">Status</dt>
                <dd className="capitalize font-medium text-[#191919]">{selectedBooking.status}</dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end border-t border-[#E8E5DF] pt-4">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-md bg-[#191919] px-4 py-2 text-sm font-medium text-[#FAF9F6]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel this reservation?"
        description={
          cancelTarget
            ? `Your ${cancelTarget.tickets} ${
                cancelTarget.tickets === 1 ? "seat" : "seats"
              } for "${cancelTarget.event?.name}" will be released immediately.`
            : ""
        }
        confirmLabel="Cancel Booking"
        cancelLabel="Keep Tickets"
        destructive
        onConfirm={async () => {
          if (cancelTarget) {
            const result = await cancelBooking(cancelTarget.id);
            if (result.error) showToast(result.error, "error");
          }
        }}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
