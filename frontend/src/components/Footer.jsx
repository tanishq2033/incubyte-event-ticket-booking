import { Link } from "react-router-dom";
import { CATEGORIES } from "../data/mockData.js";

export default function Footer() {
  return (
    <footer className="border-t border-[#E8E5DF] bg-[#FAF9F6]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="text-lg font-semibold tracking-tight text-[#191919]">
              gather<span className="text-[#A65D43]">.</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#77736E]">
              An editorial event discovery platform built for concerts, workshops, conversations,
              and local cultural gatherings worth showing up for.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-[#77736E]">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#191919]">
              <li>
                <Link to="/explore" className="hover:text-[#A65D43]">
                  Discover Events
                </Link>
              </li>
              <li>
                <Link to="/my-tickets" className="hover:text-[#A65D43]">
                  My Tickets
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-[#A65D43]">
                  Account &amp; Profile
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#A65D43]">
                  Organizer Studio
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-[#77736E]">
              Categories &amp; Contact
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#191919]">
              {CATEGORIES.slice(0, 4).map((cat) => (
                <li key={cat}>
                  <Link
                    to={`/explore?category=${encodeURIComponent(cat)}`}
                    className="hover:text-[#A65D43]"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
              <li className="pt-2 text-xs text-[#77736E]">hello@gather.events</li>
              <li className="text-xs text-[#77736E]">San Francisco · London</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#E8E5DF] pt-6 text-xs text-[#77736E] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} gather. Curated live experiences.</p>
          <p>Warm editorial design · Accessible ticketing</p>
        </div>
      </div>
    </footer>
  );
}
