import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Edit3, Plus, Search, ShieldAlert, Trash2, Users } from "lucide-react";
import { CATEGORIES } from "../data/mockData.js";
import { useGather } from "../context/GatherContext.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getAvailabilityStatus,
  isEventStarted,
} from "../utils/format.js";

export default function AdminDashboardPage() {
  const { events, currentUser, login, deleteEvent, addSeats } = useGather();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [seatTarget, setSeatTarget] = useState(null);
  const [seatInput, setSeatInput] = useState("10");
  const [seatError, setSeatError] = useState("");

  const stats = useMemo(() => {
    const upcoming = events.filter((e) => !isEventStarted(e.eventDatetime));
    const totalAvailable = upcoming.reduce((sum, e) => sum + e.availableSeats, 0);
    const soldOut = upcoming.filter((e) => e.availableSeats === 0).length;
    return {
      total: events.length,
      upcoming: upcoming.length,
      availableSeats: totalAvailable,
      soldOut,
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (categoryFilter && ev.category !== categoryFilter) return false;
        if (q) {
          const hay = `${ev.name} ${ev.eventCode} ${ev.venue} ${ev.city}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.eventDatetime) - new Date(b.eventDatetime));
  }, [events, search, categoryFilter]);

  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-[#A65D43]" />
        <h1 className="mt-4 text-2xl font-medium text-[#191919]">Admin access required</h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Switch to the Admin preview account to manage events, seat inventory, and listings.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => login({ email: "admin@gather.events", roleHint: "admin" })}
            className="rounded-md bg-[#A65D43] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#8E4D36]"
          >
            Switch to Admin Preview
          </button>
          <Link
            to="/explore"
            className="rounded-md border border-[#E8E5DF] bg-white px-5 py-2.5 text-sm font-medium text-[#191919] hover:bg-[#FAF9F6]"
          >
            Back to Discover
          </Link>
        </div>
      </div>
    );
  }

  function handleAddSeatsSubmit(e) {
    e.preventDefault();
    setSeatError("");
    const result = addSeats(seatTarget.id, Number(seatInput));
    if (result.error) {
      setSeatError(result.error);
      return;
    }
    setSeatTarget(null);
    setSeatInput("10");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E5DF] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
            Organizer Studio
          </p>
          <h1 className="mt-1.5 text-3xl font-medium tracking-tight text-[#191919]">
            Manage events
          </h1>
          <p className="mt-1 text-sm text-[#77736E]">
            Publish new gatherings, adjust schedules, and allocate additional seats.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#A65D43] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36]"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      {/* Minimal Editorial Stat Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-md border border-[#E8E5DF] bg-white p-4">
          <p className="text-xs text-[#77736E]">Total events</p>
          <p className="mt-1 text-2xl font-medium text-[#191919]">{stats.total}</p>
        </div>
        <div className="rounded-md border border-[#E8E5DF] bg-white p-4">
          <p className="text-xs text-[#77736E]">Upcoming</p>
          <p className="mt-1 text-2xl font-medium text-[#191919]">{stats.upcoming}</p>
        </div>
        <div className="rounded-md border border-[#E8E5DF] bg-white p-4">
          <p className="text-xs text-[#77736E]">Available seats</p>
          <p className="mt-1 text-2xl font-medium text-[#191919]">{stats.availableSeats}</p>
        </div>
        <div className="rounded-md border border-[#E8E5DF] bg-white p-4">
          <p className="text-xs text-[#77736E]">Sold out</p>
          <p className="mt-1 text-2xl font-medium text-[#A65D43]">{stats.soldOut}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2.5 rounded-md border border-[#E8E5DF] bg-white px-3.5 py-2.5 focus-within:border-[#A65D43]">
          <Search className="h-4 w-4 shrink-0 text-[#77736E]" />
          <span className="sr-only">Search managed events</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by event name, code, or venue..."
            className="w-full bg-transparent text-sm text-[#191919] placeholder:text-[#9B968F] focus:outline-none"
          />
        </label>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="rounded-md border border-[#E8E5DF] bg-white px-3.5 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none sm:w-52"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Table */}
      <div className="mt-6 hidden overflow-hidden rounded-md border border-[#E8E5DF] bg-white md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8E5DF] bg-[#FAF9F6] text-xs font-medium uppercase tracking-wider text-[#77736E]">
              <th className="px-5 py-3.5">Event</th>
              <th className="px-4 py-3.5">Date &amp; Venue</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Seats</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5DF]">
            {filteredEvents.map((ev) => {
              const status = getAvailabilityStatus(ev);
              const pct = ev.totalSeats
                ? Math.round((ev.availableSeats / ev.totalSeats) * 100)
                : 0;
              return (
                <tr key={ev.id} className="transition-colors hover:bg-[#FAF9F6]/60">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={ev.imageUrl}
                        alt={ev.name}
                        className="h-12 w-16 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/events/${ev.id}`}
                          className="block truncate font-medium text-[#191919] hover:text-[#A65D43]"
                        >
                          {ev.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#77736E]">
                          <span className="font-mono">{ev.eventCode}</span> · {ev.category}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-xs text-[#77736E]">
                    <p className="font-medium text-[#191919]">
                      {formatEventDate(ev.eventDatetime)} · {formatEventTime(ev.eventDatetime)}
                    </p>
                    <p className="mt-0.5">
                      {ev.venue}, {ev.city}
                    </p>
                  </td>

                  <td className="px-4 py-4 font-medium text-[#191919]">
                    {formatCurrency(ev.ticketPrice)}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-medium ${status.tone}`}
                      >
                        {ev.availableSeats} / {ev.totalSeats}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-[#F3F0EA]">
                      <div
                        className="h-full bg-[#A65D43]"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatError("");
                          setSeatInput("10");
                          setSeatTarget(ev);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-[#E8E5DF] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#191919] hover:border-[#A65D43] hover:text-[#A65D43]"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Add Seats
                      </button>

                      <Link
                        to={`/admin/events/${ev.id}/edit`}
                        className="inline-flex items-center gap-1 rounded border border-[#E8E5DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#191919] hover:bg-[#FAF9F6]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Link>

                      <button
                        type="button"
                        aria-label={`Delete ${ev.name}`}
                        onClick={() => setDeleteTarget(ev)}
                        className="inline-flex items-center justify-center rounded border border-[#E8E5DF] bg-white p-1.5 text-[#77736E] hover:border-[#9E3F2B]/40 hover:text-[#9E3F2B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredEvents.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-[#77736E]">
            No events match your current search.
          </div>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="mt-6 space-y-3 md:hidden">
        {filteredEvents.map((ev) => {
          const status = getAvailabilityStatus(ev);
          return (
            <article
              key={ev.id}
              className="rounded-md border border-[#E8E5DF] bg-white p-4"
            >
              <div className="flex gap-3">
                <img
                  src={ev.imageUrl}
                  alt={ev.name}
                  className="h-16 w-20 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#77736E]">{ev.eventCode}</span>
                    <span
                      className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-medium ${status.tone}`}
                    >
                      {ev.availableSeats} / {ev.totalSeats} seats
                    </span>
                  </div>
                  <h2 className="mt-1 text-sm font-medium text-[#191919]">{ev.name}</h2>
                  <p className="mt-1 text-xs text-[#77736E]">
                    {formatEventDate(ev.eventDatetime)} · {formatCurrency(ev.ticketPrice)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-[#E8E5DF] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setSeatError("");
                    setSeatInput("10");
                    setSeatTarget(ev);
                  }}
                  className="flex-1 rounded border border-[#E8E5DF] bg-[#FAF9F6] py-1.5 text-xs font-medium text-[#191919]"
                >
                  + Add Seats
                </button>
                <Link
                  to={`/admin/events/${ev.id}/edit`}
                  className="flex-1 rounded border border-[#E8E5DF] bg-white py-1.5 text-center text-xs font-medium text-[#191919]"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(ev)}
                  className="rounded border border-[#E8E5DF] px-3 py-1.5 text-xs font-medium text-[#9E3F2B]"
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add Seats Modal */}
      {seatTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-title"
        >
          <form
            onSubmit={handleAddSeatsSubmit}
            className="w-full max-w-sm rounded-md border border-[#E8E5DF] bg-[#FAF9F6] p-6 shadow-md"
          >
            <h2 id="add-seats-title" className="text-lg font-medium text-[#191919]">
              Add seats
            </h2>
            <p className="mt-1 text-xs text-[#77736E]">
              {seatTarget.name} currently has{" "}
              <strong className="text-[#191919]">{seatTarget.availableSeats}</strong> available of{" "}
              {seatTarget.totalSeats} total seats.
            </p>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-medium text-[#191919]">
                Additional seats to release
              </span>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={seatInput}
                onChange={(e) => setSeatInput(e.target.value)}
                className="w-full rounded-md border border-[#E8E5DF] bg-white px-3 py-2 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
              />
            </label>

            {seatError && <p className="mt-2 text-xs text-[#9E3F2B]">{seatError}</p>}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="rounded-md border border-[#E8E5DF] bg-white px-4 py-2 text-sm font-medium text-[#191919]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#A65D43] px-4 py-2 text-sm font-medium text-white hover:bg-[#8E4D36]"
              >
                Add Seats
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        description={
          deleteTarget
            ? `Removing "${deleteTarget.name}" (${deleteTarget.eventCode}) will permanently take it off the Discover catalog.`
            : ""
        }
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          if (deleteTarget) deleteEvent(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
