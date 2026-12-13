import { Link } from "react-router-dom";
import { Calendar, MapPin } from "lucide-react";
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getAvailabilityStatus,
} from "../utils/format.js";

export default function EventCard({ event }) {
  const status = getAvailabilityStatus(event);

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-[#E8E5DF] bg-white transition-colors hover:border-[#CFCAC0]">
      <Link to={`/events/${event.id}`} className="block overflow-hidden bg-[#F3F0EA]">
        <div className="aspect-[16/10] w-full overflow-hidden">
          <img
            src={event.imageUrl}
            alt={event.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#A65D43]">{event.category}</span>
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${status.tone}`}
          >
            {status.label}
          </span>
        </div>

        <Link to={`/events/${event.id}`} className="mt-2.5 block">
          <h3 className="line-clamp-2 text-base font-medium leading-snug text-[#191919] transition-colors group-hover:text-[#A65D43]">
            {event.name}
          </h3>
        </Link>

        <div className="mt-3 space-y-1.5 text-xs text-[#77736E]">
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#9B968F]" />
            <span>
              {formatEventDate(event.eventDatetime)} · {formatEventTime(event.eventDatetime)}
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9B968F]" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#E8E5DF] pt-4 mt-5">
          <div>
            <span className="text-sm font-semibold text-[#191919]">
              {formatCurrency(event.ticketPrice)}
            </span>
            {event.ticketPrice > 0 && (
              <span className="ml-1 text-xs text-[#77736E]">/ ticket</span>
            )}
          </div>

          <Link
            to={`/events/${event.id}`}
            className="text-xs font-medium text-[#191919] underline decoration-[#E8E5DF] underline-offset-4 transition-colors hover:text-[#A65D43] hover:decoration-[#A65D43]"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
