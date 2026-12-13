import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MapPin, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { CATEGORIES } from "../data/mockData.js";
import { useGather } from "../context/GatherContext.jsx";
import EventCard from "../components/EventCard.jsx";
import { isEventStarted } from "../utils/format.js";

export default function ExplorePage() {
  const { events } = useGather();
  const [searchParams, setSearchParams] = useSearchParams();

  const [nameQuery, setNameQuery] = useState(searchParams.get("q") || "");
  const [venueQuery, setVenueQuery] = useState(searchParams.get("venue") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [startDate, setStartDate] = useState(searchParams.get("startDate") || "");
  const [endDate, setEndDate] = useState(searchParams.get("endDate") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [includePast, setIncludePast] = useState(false);

  useEffect(() => {
    setNameQuery(searchParams.get("q") || "");
    setVenueQuery(searchParams.get("venue") || "");
    setCategory(searchParams.get("category") || "");
  }, [searchParams]);

  function syncCategoryParam(nextCat) {
    setCategory(nextCat);
    const next = new URLSearchParams(searchParams);
    if (nextCat) next.set("category", nextCat);
    else next.delete("category");
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setNameQuery("");
    setVenueQuery("");
    setCategory("");
    setStartDate("");
    setEndDate("");
    setMinPrice("");
    setMaxPrice("");
    setIncludePast(false);
    setSearchParams({}, { replace: true });
  }

  const hasActiveFilters = Boolean(
    nameQuery || venueQuery || category || startDate || endDate || minPrice || maxPrice || includePast,
  );

  const filteredEvents = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    const v = venueQuery.trim().toLowerCase();
    const minP = minPrice !== "" ? Number(minPrice) : null;
    const maxP = maxPrice !== "" ? Number(maxPrice) : null;

    return events
      .filter((ev) => {
        if (!includePast && isEventStarted(ev.eventDatetime)) return false;
        if (q) {
          const matchText = `${ev.name} ${ev.description} ${ev.eventCode}`.toLowerCase();
          if (!matchText.includes(q)) return false;
        }
        if (v) {
          const matchVenue = `${ev.venue} ${ev.city} ${ev.address}`.toLowerCase();
          if (!matchVenue.includes(v)) return false;
        }
        if (category && ev.category !== category) return false;
        if (startDate) {
          const eventDay = new Date(ev.eventDatetime).toISOString().slice(0, 10);
          if (eventDay < startDate) return false;
        }
        if (endDate) {
          const eventDay = new Date(ev.eventDatetime).toISOString().slice(0, 10);
          if (eventDay > endDate) return false;
        }
        if (minP !== null && !Number.isNaN(minP) && ev.ticketPrice < minP) return false;
        if (maxP !== null && !Number.isNaN(maxP) && ev.ticketPrice > maxP) return false;
        return true;
      })
      .sort((a, b) => new Date(a.eventDatetime) - new Date(b.eventDatetime));
  }, [events, includePast, nameQuery, venueQuery, category, startDate, endDate, minPrice, maxPrice]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E5DF] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
            Discover
          </p>
          <h1 className="mt-1.5 text-3xl font-medium tracking-tight text-[#191919]">
            Explore events
          </h1>
          <p className="mt-1 text-sm text-[#77736E]">
            Filter upcoming concerts, workshops, sports, theatre, and conferences.
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm text-[#77736E]">
          <label className="inline-flex cursor-pointer items-center gap-2 select-none">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => setIncludePast(e.target.checked)}
              className="h-4 w-4 rounded border-[#CFCAC0] accent-[#A65D43]"
            />
            <span>Include past events</span>
          </label>
        </div>
      </div>

      {/* Filter Panel */}
      <section
        aria-label="Event filters"
        className="mt-6 rounded-md border border-[#E8E5DF] bg-white p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <label className="lg:col-span-4">
            <span className="mb-1 block text-xs font-medium text-[#77736E]">Event name</span>
            <div className="flex items-center gap-2 rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2 focus-within:border-[#A65D43]">
              <Search className="h-4 w-4 shrink-0 text-[#77736E]" />
              <input
                type="text"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder="Search by title or keyword..."
                className="w-full bg-transparent text-sm text-[#191919] placeholder:text-[#9B968F] focus:outline-none"
              />
            </div>
          </label>

          <label className="lg:col-span-3">
            <span className="mb-1 block text-xs font-medium text-[#77736E]">Venue or city</span>
            <div className="flex items-center gap-2 rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2 focus-within:border-[#A65D43]">
              <MapPin className="h-4 w-4 shrink-0 text-[#77736E]" />
              <input
                type="text"
                value={venueQuery}
                onChange={(e) => setVenueQuery(e.target.value)}
                placeholder="e.g. San Francisco, Conservatory..."
                className="w-full bg-transparent text-sm text-[#191919] placeholder:text-[#9B968F] focus:outline-none"
              />
            </div>
          </label>

          <label className="lg:col-span-3">
            <span className="mb-1 block text-xs font-medium text-[#77736E]">Category</span>
            <select
              value={category}
              onChange={(e) => syncCategoryParam(e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end lg:col-span-2">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F3F0EA] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#E8E5DF] pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <label>
            <span className="mb-1 block text-xs font-medium text-[#77736E]">From date</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-1.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-[#77736E]">To date</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-1.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-[#77736E]">Min price ($)</span>
            <input
              type="number"
              min="0"
              step="1"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-1.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-[#77736E]">Max price ($)</span>
            <input
              type="number"
              min="0"
              step="1"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Any"
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-1.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* Results Header */}
      <div className="mt-6 flex items-center justify-between text-xs text-[#77736E]">
        <span>
          Showing <strong className="font-medium text-[#191919]">{filteredEvents.length}</strong>{" "}
          {filteredEvents.length === 1 ? "event" : "events"}
          {category ? ` in ${category}` : ""}
        </span>
      </div>

      {/* Results Grid or Empty State */}
      {filteredEvents.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-md border border-[#E8E5DF] bg-white px-6 py-16 text-center">
          <SlidersHorizontal className="mx-auto h-7 w-7 text-[#A65D43]" />
          <h2 className="mt-4 text-lg font-medium text-[#191919]">
            No events match your filters
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#77736E]">
            Try broadening your date range, adjusting the price ceiling, or clearing the current
            search query.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#333333]"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
