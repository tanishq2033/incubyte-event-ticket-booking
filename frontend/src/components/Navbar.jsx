import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Ticket, User, X } from "lucide-react";
import { CATEGORIES } from "../data/mockData.js";
import { useGather } from "../context/GatherContext.jsx";

export default function Navbar() {
  const { currentUser, logout, userBookings } = useGather();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const catRef = useRef(null);
  const profRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setCategoriesOpen(false);
    setProfileOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleOutside(e) {
      if (catRef.current && !catRef.current.contains(e.target)) {
        setCategoriesOpen(false);
      }
      if (profRef.current && !profRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") {
        setCategoriesOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const upcomingCount = userBookings.filter(
    (b) => b.status === "confirmed" && b.event && new Date(b.event.eventDatetime) > new Date(),
  ).length;

  const initials = currentUser
    ? currentUser.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  const linkClass = ({ isActive }) =>
    `text-sm transition-colors ${
      isActive ? "text-[#191919] font-medium" : "text-[#77736E] hover:text-[#191919]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E5DF] bg-[#FAF9F6]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="text-xl font-semibold tracking-tight text-[#191919]"
            aria-label="gather. home"
          >
            gather<span className="text-[#A65D43]">.</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
            <NavLink to="/explore" className={linkClass}>
              Discover
            </NavLink>

            <div className="relative" ref={catRef}>
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                aria-expanded={categoriesOpen}
                className="flex items-center gap-1 text-sm text-[#77736E] transition-colors hover:text-[#191919]"
              >
                Categories
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    categoriesOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {categoriesOpen && (
                <div className="absolute left-0 mt-3 w-56 rounded-md border border-[#E8E5DF] bg-white py-1.5 shadow-sm">
                  {CATEGORIES.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => navigate(`/explore?category=${encodeURIComponent(category)}`)}
                      className="flex w-full items-center justify-between px-4 py-2 text-left text-sm text-[#191919] transition-colors hover:bg-[#FAF9F6] hover:text-[#A65D43]"
                    >
                      <span>{category}</span>
                    </button>
                  ))}
                  <div className="my-1 border-t border-[#E8E5DF]" />
                  <Link
                    to="/explore"
                    className="block px-4 py-2 text-xs font-medium text-[#77736E] hover:text-[#191919]"
                  >
                    Browse all events →
                  </Link>
                </div>
              )}
            </div>

            <NavLink to="/my-tickets" className={linkClass}>
              <span className="inline-flex items-center gap-1.5">
                My Tickets
                {currentUser && upcomingCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F3F0EA] px-1 text-[11px] font-medium text-[#191919]">
                    {upcomingCount}
                  </span>
                )}
              </span>
            </NavLink>

            {currentUser?.role === "admin" && (
              <NavLink to="/admin" className={linkClass}>
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {currentUser ? (
            <div className="relative" ref={profRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                className="flex items-center gap-2.5 rounded-md border border-[#E8E5DF] bg-white px-2.5 py-1.5 text-sm transition-colors hover:border-[#CFCAC0]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#A65D43] text-[11px] font-medium text-white">
                  {initials}
                </span>
                <span className="max-w-[130px] truncate text-[#191919]">{currentUser.name}</span>
                {currentUser.role === "admin" && (
                  <span className="rounded bg-[#F3F0EA] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#77736E]">
                    Admin
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-[#77736E]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-md border border-[#E8E5DF] bg-white py-1.5 shadow-sm">
                  <div className="border-b border-[#E8E5DF] px-4 py-2.5">
                    <p className="truncate text-sm font-medium text-[#191919]">
                      {currentUser.name}
                    </p>
                    <p className="truncate text-xs text-[#77736E]">{currentUser.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-[#191919] hover:bg-[#FAF9F6]"
                  >
                    <User className="h-4 w-4 text-[#77736E]" />
                    Profile &amp; Preferences
                  </Link>
                  <Link
                    to="/my-tickets"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-[#191919] hover:bg-[#FAF9F6]"
                  >
                    <Ticket className="h-4 w-4 text-[#77736E]" />
                    My Tickets
                  </Link>
                  {currentUser.role === "admin" && (
                    <Link
                      to="/admin"
                      className="block px-4 py-2 text-sm text-[#A65D43] hover:bg-[#FAF9F6]"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <div className="my-1 border-t border-[#E8E5DF]" />
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate("/");
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#77736E] hover:bg-[#FAF9F6] hover:text-[#191919]"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-sm text-[#77736E] transition-colors hover:text-[#191919]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-[#191919] px-4 py-2 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#333333]"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E8E5DF] bg-white text-[#191919] md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E8E5DF] bg-[#FAF9F6] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <Link
              to="/explore"
              className="rounded-md px-3 py-2 text-sm font-medium text-[#191919] hover:bg-[#F3F0EA]"
            >
              Discover Events
            </Link>
            <Link
              to="/my-tickets"
              className="rounded-md px-3 py-2 text-sm font-medium text-[#191919] hover:bg-[#F3F0EA]"
            >
              My Tickets {currentUser && upcomingCount > 0 ? `(${upcomingCount})` : ""}
            </Link>
            {currentUser?.role === "admin" && (
              <Link
                to="/admin"
                className="rounded-md px-3 py-2 text-sm font-medium text-[#A65D43] hover:bg-[#F3F0EA]"
              >
                Admin Dashboard
              </Link>
            )}
          </nav>

          <div className="mt-3 border-t border-[#E8E5DF] pt-3">
            <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#77736E]">
              Categories
            </p>
            <div className="grid grid-cols-2 gap-1">
              {CATEGORIES.map((category) => (
                <Link
                  key={category}
                  to={`/explore?category=${encodeURIComponent(category)}`}
                  className="rounded-md px-3 py-1.5 text-xs text-[#191919] hover:bg-[#F3F0EA]"
                >
                  {category}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-[#E8E5DF] pt-3">
            {currentUser ? (
              <div className="flex items-center justify-between px-3">
                <Link to="/profile" className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#A65D43] text-xs font-medium text-white">
                    {initials}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[#191919]">{currentUser.name}</p>
                    <p className="text-xs text-[#77736E]">View profile</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  className="text-xs font-medium text-[#77736E] hover:text-[#191919]"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  className="flex-1 rounded-md border border-[#E8E5DF] bg-white py-2 text-center text-sm font-medium text-[#191919]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="flex-1 rounded-md bg-[#191919] py-2 text-center text-sm font-medium text-[#FAF9F6]"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
