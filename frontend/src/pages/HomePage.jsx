import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, Search } from "lucide-react";
import { CATEGORIES } from "../data/mockData.js";
import { useGather } from "../context/GatherContext.jsx";
import EventCard from "../components/EventCard.jsx";
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  isEventStarted,
} from "../utils/format.js";

export default function HomePage() {
  const { events, currentUser } = useGather();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("");

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((ev) => !isEventStarted(ev.eventDatetime))
        .sort((a, b) => new Date(a.eventDatetime) - new Date(b.eventDatetime)),
    [events],
  );

  const featuredPrimary = useMemo(
    () => upcomingEvents.find((ev) => ev.featured) || upcomingEvents[0],
    [upcomingEvents],
  );

  const featuredList = useMemo(
    () => upcomingEvents.filter((ev) => ev.featured).slice(0, 3),
    [upcomingEvents],
  );

  const popularEvents = useMemo(
    () => upcomingEvents.filter((ev) => ev.popular).slice(0, 3),
    [upcomingEvents],
  );

  const recentlyAddedEvents = useMemo(
    () => upcomingEvents.filter((ev) => ev.recentlyAdded).slice(0, 3),
    [upcomingEvents],
  );

  const cities = useMemo(
    () => [...new Set(upcomingEvents.map((e) => e.venue))].sort(),
    [upcomingEvents],
  );

  function handleHeroSearch(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (locationFilter.trim()) params.set("venue", locationFilter.trim());
    navigate(`/explore${params.toString() ? `?${params.toString()}` : ""}`);
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#E8E5DF] bg-[#FAF9F6]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
              Curated live gatherings
            </p>
            <h1 className="mt-3 text-3xl font-medium tracking-tight text-[#191919] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Good things happen when we get together.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-[#77736E]">
              Find experiences, meet people and make plans worth remembering.
            </p>

            {/* Search & Location Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-7 flex flex-col gap-2 rounded-md border border-[#E8E5DF] bg-white p-2 sm:flex-row sm:items-center"
            >
              <label className="flex flex-1 items-center gap-2.5 px-2.5 py-1.5">
                <Search className="h-4 w-4 shrink-0 text-[#77736E]" />
                <span className="sr-only">Search events</span>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search concerts, workshops, talks..."
                  className="w-full bg-transparent text-sm text-[#191919] placeholder:text-[#9B968F] focus:outline-none"
                />
              </label>

              <div className="hidden h-6 w-px bg-[#E8E5DF] sm:block" />

              <label className="flex items-center gap-2 border-t border-[#E8E5DF] px-2.5 py-1.5 sm:w-44 sm:border-t-0">
                <MapPin className="h-4 w-4 shrink-0 text-[#77736E]" />
                <span className="sr-only">Filter by location</span>
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full bg-transparent text-sm text-[#191919] focus:outline-none"
                >
                  <option value="">All venues</option>
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                className="rounded-md bg-[#A65D43] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36]"
              >
                Explore Events
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#77736E]">
              <span>{upcomingEvents.length} upcoming gatherings</span>
              <span>·</span>
              <span>Transparent pricing &amp; instant passes</span>
            </div>
          </div>

          {/* Featured Event Highlight */}
          {featuredPrimary && (
            <div className="lg:col-span-6">
              <Link
                to={`/events/${featuredPrimary.id}`}
                className="group block overflow-hidden rounded-md border border-[#E8E5DF] bg-white transition-colors hover:border-[#CFCAC0]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3F0EA]">
                  <img
                    src={featuredPrimary.imageUrl}
                    alt={featuredPrimary.name}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                  />
                  <span className="absolute top-3 left-3 rounded border border-[#E8E5DF] bg-[#FAF9F6]/95 px-2.5 py-1 text-[11px] font-medium text-[#191919]">
                    Featured Event
                  </span>
                </div>
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between text-xs text-[#77736E]">
                    <span className="font-medium text-[#A65D43]">
                      {featuredPrimary.category}
                    </span>
                    <span>{featuredPrimary.availableSeats} seats left</span>
                  </div>
                  <h2 className="mt-2 text-xl font-medium tracking-tight text-[#191919] transition-colors group-hover:text-[#A65D43]">
                    {featuredPrimary.name}
                  </h2>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E5DF] pt-3 text-xs text-[#77736E]">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatEventDate(featuredPrimary.eventDatetime)} ·{" "}
                        {formatEventTime(featuredPrimary.eventDatetime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {featuredPrimary.venue}, {featuredPrimary.city}
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-[#191919]">
                      {formatCurrency(featuredPrimary.ticketPrice)}
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Event Categories */}
      <section className="border-b border-[#E8E5DF] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-medium text-[#77736E]">Browse by category</h2>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => {
                const count = upcomingEvents.filter((e) => e.category === category).length;
                return (
                  <Link
                    key={category}
                    to={`/explore?category=${encodeURIComponent(category)}`}
                    className="inline-flex items-center gap-2 rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191919] transition-colors hover:border-[#A65D43] hover:text-[#A65D43]"
                  >
                    <span>{category}</span>
                    <span className="text-xs text-[#77736E]">{count}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-medium tracking-tight text-[#191919]">
              Upcoming events
            </h2>
            <p className="mt-1 text-sm text-[#77736E]">
              Reserve your spot for concerts, studios, and talks happening soon.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#A65D43] hover:text-[#8E4D36]"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {upcomingEvents.slice(0, 6).map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </section>

      {/* Featured & Popular Events */}
      <section className="border-t border-[#E8E5DF] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-medium tracking-tight text-[#191919]">
                Popular &amp; featured
              </h2>
              <p className="mt-1 text-sm text-[#77736E]">
                Gatherings filling up quickly across our partner venues.
              </p>
            </div>
            <Link
              to="/explore"
              className="text-sm font-medium text-[#77736E] hover:text-[#191919]"
            >
              Explore catalog →
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(popularEvents.length ? popularEvents : featuredList).map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </div>
      </section>

      {/* Recently Added Events */}
      <section className="border-t border-[#E8E5DF] bg-[#FAF9F6]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-medium tracking-tight text-[#191919]">
                Recently added
              </h2>
              <p className="mt-1 text-sm text-[#77736E]">
                Freshly announced schedules and newly opened seat releases.
              </p>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
            {recentlyAddedEvents.map((event) => (
              <Link
                key={event.id}
                to={`/events/${event.id}`}
                className="group flex items-start gap-4 rounded-md border border-[#E8E5DF] bg-white p-4 transition-colors hover:border-[#CFCAC0]"
              >
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded bg-[#F3F0EA]">
                  <img
                    src={event.imageUrl}
                    alt={event.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-[#A65D43]">{event.category}</p>
                  <h3 className="mt-1 line-clamp-2 text-sm font-medium text-[#191919] group-hover:text-[#A65D43]">
                    {event.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#77736E]">
                    {formatEventDate(event.eventDatetime)} · {formatCurrency(event.ticketPrice)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
