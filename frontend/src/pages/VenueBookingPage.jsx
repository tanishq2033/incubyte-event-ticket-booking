import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useGather } from "../context/GatherContext.jsx";
import { buildVenueSections } from "../data/venueSections.js";
import TicketCountModal from "../components/TicketCountModal.jsx";
import VenueSeatMap from "../components/VenueSeatMap.jsx";
import SeatPickerPanel from "../components/SeatPickerPanel.jsx";
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  isEventStarted,
} from "../utils/format.js";

const PRICE_FILTERS = [
  { id: "all", label: "All prices" },
  { id: "under-60", label: "Under $60" },
  { id: "60-120", label: "$60 – $120" },
  { id: "over-120", label: "$120+" },
];

export default function VenueBookingPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { events, currentUser } = useGather();

  const event = events.find((e) => e.id === id);
  const qtyParam = Number(searchParams.get("qty"));

  const [ticketCount, setTicketCount] = useState(
    Number.isInteger(qtyParam) && qtyParam >= 1 ? Math.min(10, qtyParam) : 2,
  );
  const [countModalOpen, setCountModalOpen] = useState(!qtyParam);
  const [priceFilter, setPriceFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("asc");
  const [priceMenuOpen, setPriceMenuOpen] = useState(false);
  const [hoveredSectionId, setHoveredSectionId] = useState(null);
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  const priceMenuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (priceMenuRef.current && !priceMenuRef.current.contains(e.target)) {
        setPriceMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const sections = useMemo(() => buildVenueSections(event), [event]);

  const selectedSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) || null,
    [sections, selectedSectionId],
  );

  // Auto-select best contiguous/available seats when opening a section or changing ticket count
  function pickDefaultSeats(section, count) {
    if (!section) return [];
    const open = section.seats.filter((s) => s.available).map((s) => s.label);
    return open.slice(0, count);
  }

  function handleSelectSection(section) {
    if (!section || section.availableSeats < ticketCount) return;
    setSelectedSectionId(section.id);
    setSelectedSeats(pickDefaultSeats(section, ticketCount));
  }

  function handleToggleSeat(seatLabel) {
    setSelectedSeats((prev) => {
      if (prev.includes(seatLabel)) {
        return prev.filter((s) => s !== seatLabel);
      }
      if (prev.length >= ticketCount) {
        return [...prev.slice(1), seatLabel];
      }
      return [...prev, seatLabel];
    });
  }

  function handleUpdateTicketCount(nextCount) {
    setTicketCount(nextCount);
    setCountModalOpen(false);
    const next = new URLSearchParams(searchParams);
    next.set("qty", String(nextCount));
    setSearchParams(next, { replace: true });

    if (selectedSection) {
      if (selectedSection.availableSeats < nextCount) {
        setSelectedSectionId(null);
        setSelectedSeats([]);
      } else {
        setSelectedSeats(pickDefaultSeats(selectedSection, nextCount));
      }
    }
  }

  const displayedSections = useMemo(() => {
    const filtered = sections.filter((s) => {
      if (priceFilter === "under-60") return s.price < 60;
      if (priceFilter === "60-120") return s.price >= 60 && s.price <= 120;
      if (priceFilter === "over-120") return s.price > 120;
      return true;
    });
    return [...filtered].sort((a, b) => {
      const aLive = a.availableSeats >= ticketCount;
      const bLive = b.availableSeats >= ticketCount;
      if (aLive !== bLive) return aLive ? -1 : 1;
      return sortOrder === "asc" ? a.price - b.price : b.price - a.price;
    });
  }, [sections, priceFilter, sortOrder, ticketCount]);

  const liveCount = displayedSections.filter((s) => s.availableSeats >= ticketCount).length;

  if (!event) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Event not found</h1>
        <Link
          to="/explore"
          className="mt-5 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6]"
        >
          Back to Explore
        </Link>
      </div>
    );
  }

  const started = isEventStarted(event.eventDatetime);
  const soldOut = event.availableSeats <= 0;

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Sign in to select seats</h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Sign in to choose your venue section and reserve seats for {event.name}.
        </p>
        <Link
          to={`/login?redirect=${encodeURIComponent(`/events/${event.id}/seats`)}`}
          className="mt-6 inline-block rounded-md bg-[#A65D43] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#8E4D36]"
        >
          Sign In to Continue
        </Link>
      </div>
    );
  }

  if (started || soldOut) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">
          {started ? "This event has already started" : "This event is sold out"}
        </h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Seat selection is no longer open for {event.name}.
        </p>
        <Link
          to={`/events/${event.id}`}
          className="mt-6 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6]"
        >
          Back to Event Details
        </Link>
      </div>
    );
  }

  function handleProceedToCheckout() {
    if (!selectedSection || selectedSeats.length !== ticketCount) return;
    const params = new URLSearchParams({
      qty: String(ticketCount),
      section: selectedSection.name,
      seats: selectedSeats.join(","),
    });
    navigate(`/book/${event.id}?${params.toString()}`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <p className="mb-3 text-sm text-[#77736E]">Illustrative seat map. Reservations are general admission.</p>
      {/* Sub-header Bar */}
      <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#E8E5DF] pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E8E5DF] bg-white px-3 py-1.5 text-xs font-medium text-[#191919] hover:bg-[#FAF9F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Event Details
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-base font-medium text-[#191919] sm:text-lg">
              {event.name}
            </h1>
            <p className="truncate text-xs text-[#77736E]">
              {formatEventDate(event.eventDatetime)} · {formatEventTime(event.eventDatetime)} ·{" "}
              {event.venue}, {event.city}
            </p>
          </div>
        </div>
      </div>

      {/* Main Split Venue Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive SVG Venue Map */}
        <div className="lg:col-span-7 xl:col-span-8">
          <VenueSeatMap
            sections={sections}
            ticketCount={ticketCount}
            selectedSectionId={selectedSectionId}
            hoveredSectionId={hoveredSectionId}
            onHoverSection={setHoveredSectionId}
            onSelectSection={handleSelectSection}
          />
        </div>

        {/* Right: Choose Your Section / Seat Picker */}
        <aside className="rounded-md border border-[#E8E5DF] bg-white p-5 sm:p-6 lg:col-span-5 xl:col-span-4">
          {selectedSection ? (
            <SeatPickerPanel
              section={selectedSection}
              ticketCount={ticketCount}
              selectedSeats={selectedSeats}
              onToggleSeat={handleToggleSeat}
              onBackToSections={() => {
                setSelectedSectionId(null);
                setSelectedSeats([]);
              }}
              onProceedToCheckout={handleProceedToCheckout}
            />
          ) : (
            <div className="flex h-full flex-col">
              <h2 className="text-xl font-medium tracking-tight text-[#191919]">
                Choose your section
              </h2>

              {/* Filter Pills Row (matching District / BookMyShow layout) */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCountModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#191919] px-3.5 py-1.5 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#333333]"
                >
                  <span>
                    {ticketCount} {ticketCount === 1 ? "ticket" : "tickets"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                <div className="relative" ref={priceMenuRef}>
                  <button
                    type="button"
                    onClick={() => setPriceMenuOpen((p) => !p)}
                    aria-expanded={priceMenuOpen}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      priceFilter !== "all"
                        ? "border-[#A65D43] bg-[#A65D43]/10 text-[#A65D43]"
                        : "border-[#E8E5DF] bg-white text-[#191919] hover:border-[#CFCAC0]"
                    }`}
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>
                      {PRICE_FILTERS.find((f) => f.id === priceFilter)?.label || "Price"}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {priceMenuOpen && (
                    <div className="absolute left-0 z-20 mt-2 w-48 rounded-md border border-[#E8E5DF] bg-white py-1.5 shadow-md">
                      <p className="px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-[#77736E]">
                        Price range
                      </p>
                      {PRICE_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setPriceFilter(f.id);
                            setPriceMenuOpen(false);
                          }}
                          className={`block w-full px-3 py-1.5 text-left text-xs ${
                            priceFilter === f.id
                              ? "bg-[#FAF9F6] font-medium text-[#A65D43]"
                              : "text-[#191919] hover:bg-[#FAF9F6]"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                      <div className="my-1 border-t border-[#E8E5DF]" />
                      <p className="px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-[#77736E]">
                        Sort order
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSortOrder("asc");
                          setPriceMenuOpen(false);
                        }}
                        className={`block w-full px-3 py-1.5 text-left text-xs ${
                          sortOrder === "asc"
                            ? "bg-[#FAF9F6] font-medium text-[#A65D43]"
                            : "text-[#191919] hover:bg-[#FAF9F6]"
                        }`}
                      >
                        Price: Low to High
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSortOrder("desc");
                          setPriceMenuOpen(false);
                        }}
                        className={`block w-full px-3 py-1.5 text-left text-xs ${
                          sortOrder === "desc"
                            ? "bg-[#FAF9F6] font-medium text-[#A65D43]"
                            : "text-[#191919] hover:bg-[#FAF9F6]"
                        }`}
                      >
                        Price: High to Low
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#77736E]">
                {liveCount} {liveCount === 1 ? "section" : "sections"} live
              </p>

              {/* Scrollable Section List */}
              <div className="mt-2 divide-y divide-[#E8E5DF] overflow-y-auto lg:max-h-[460px]">
                {displayedSections.map((sec) => {
                  const unavailable = sec.availableSeats < ticketCount || sec.availableSeats === 0;
                  const isHovered = hoveredSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      disabled={unavailable}
                      onMouseEnter={() => setHoveredSectionId(sec.id)}
                      onMouseLeave={() => setHoveredSectionId(null)}
                      onClick={() => handleSelectSection(sec)}
                      className={`flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors ${
                        unavailable
                          ? "cursor-not-allowed opacity-50"
                          : isHovered
                            ? "bg-[#FAF9F6] px-2 -mx-2 rounded"
                            : "hover:bg-[#FAF9F6]/70"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className="mt-1 h-3 w-3 shrink-0 rounded-sm border border-[#191919]/15"
                          style={{ backgroundColor: unavailable ? "#EAE7E1" : sec.fill }}
                        />
                        <div>
                          <p className="text-sm font-medium text-[#191919]">{sec.name}</p>
                          <p className="mt-0.5 text-xs text-[#77736E]">
                            {formatCurrency(sec.price)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        {sec.availableSeats === 0 ? (
                          <span className="text-xs font-medium text-[#77736E]">Sold out</span>
                        ) : sec.availableSeats < ticketCount ? (
                          <span className="text-xs text-[#9E3F2B]">
                            Only {sec.availableSeats} left
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-[#3D6348]">
                            {sec.availableSeats} left →
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}

                {displayedSections.length === 0 && (
                  <div className="py-10 text-center text-xs text-[#77736E]">
                    No sections match the selected price filter.
                    <button
                      type="button"
                      onClick={() => setPriceFilter("all")}
                      className="mt-2 block w-full font-medium text-[#A65D43] hover:underline"
                    >
                      Show all prices
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Before You Go! Ticket Quantity Modal */}
      <TicketCountModal
        open={countModalOpen}
        initialCount={ticketCount}
        maxAvailable={event.availableSeats}
        canDismiss={Boolean(qtyParam)}
        onProceed={handleUpdateTicketCount}
        onClose={() => setCountModalOpen(false)}
      />
    </div>
  );
}
