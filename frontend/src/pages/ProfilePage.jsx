import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shield, Ticket, UserCheck } from "lucide-react";
import { useGather } from "../context/GatherContext.jsx";
import { isEventStarted } from "../utils/format.js";

export default function ProfilePage() {
  const { currentUser, userBookings, updateProfile, login, logout } = useGather();
  const navigate = useNavigate();

  const [name, setName] = useState(currentUser?.name || "");
  const [city, setCity] = useState(currentUser?.city || "");
  const [bio, setBio] = useState(currentUser?.bio || "");
  const [newsletter, setNewsletter] = useState(Boolean(currentUser?.newsletter));

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Sign in to view your profile</h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Manage your account details and city preferences.
        </p>
        <Link
          to="/login?redirect=/profile"
          className="mt-6 inline-block rounded-md bg-[#A65D43] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#8E4D36]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const upcomingCount = userBookings.filter(
    (b) => b.status === "confirmed" && b.event && !isEventStarted(b.event.eventDatetime),
  ).length;
  const pastCount = userBookings.filter(
    (b) => b.status === "confirmed" && b.event && isEventStarted(b.event.eventDatetime),
  ).length;

  const initials = currentUser.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function handleSave(e) {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({ name: name.trim(), city: city.trim(), bio: bio.trim(), newsletter });
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E5DF] pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#A65D43] text-lg font-medium text-white">
            {initials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-medium text-[#191919]">{currentUser.name}</h1>
              <span className="rounded border border-[#E8E5DF] bg-white px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-[#77736E]">
                {currentUser.role}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[#77736E]">
              {currentUser.email} · Member since {currentUser.memberSince}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/");
          }}
          className="self-start rounded-md border border-[#E8E5DF] bg-white px-4 py-2 text-sm font-medium text-[#191919] hover:bg-[#F3F0EA] sm:self-auto"
        >
          Sign Out
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Editable Form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-md border border-[#E8E5DF] bg-white p-6 lg:col-span-7"
        >
          <h2 className="text-base font-medium text-[#191919]">Personal details</h2>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#77736E]">Display name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#77736E]">Home city</span>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#77736E]">Short bio</span>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-[#191919]">
            <input
              type="checkbox"
              checked={newsletter}
              onChange={(e) => setNewsletter(e.target.checked)}
              className="h-4 w-4 rounded border-[#CFCAC0] accent-[#A65D43]"
            />
            <span>Receive weekly curated event dispatches for {city || "your city"}</span>
          </label>

          <div className="pt-2">
            <button
              type="submit"
              className="rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#333333]"
            >
              Save Changes
            </button>
          </div>
        </form>

        {/* Right: Activity & Role Preview */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-md border border-[#E8E5DF] bg-white p-6">
            <h2 className="text-base font-medium text-[#191919]">Your activity</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-md border border-[#E8E5DF] bg-[#FAF9F6] p-4">
                <p className="text-xs text-[#77736E]">Upcoming</p>
                <p className="mt-1 text-2xl font-medium text-[#191919]">{upcomingCount}</p>
              </div>
              <div className="rounded-md border border-[#E8E5DF] bg-[#FAF9F6] p-4">
                <p className="text-xs text-[#77736E]">Attended</p>
                <p className="mt-1 text-2xl font-medium text-[#191919]">{pastCount}</p>
              </div>
            </div>

            <Link
              to="/my-tickets"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-[#E8E5DF] bg-[#FAF9F6] py-2.5 text-sm font-medium text-[#191919] hover:bg-[#F3F0EA]"
            >
              <Ticket className="h-4 w-4 text-[#A65D43]" />
              Open My Tickets
            </Link>

            {currentUser.role === "admin" && (
              <Link
                to="/admin"
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-md bg-[#A65D43] py-2.5 text-sm font-medium text-white hover:bg-[#8E4D36]"
              >
                <Shield className="h-4 w-4" />
                Open Admin Dashboard
              </Link>
            )}
          </div>

          <div className="rounded-md border border-[#E8E5DF] bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#77736E]">
              <UserCheck className="h-4 w-4 text-[#A65D43]" />
              Preview mode switch
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#77736E]">
              Switch between Customer and Admin views to inspect both role interfaces.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const u = login({ email: "maya@gather.events", roleHint: "customer" });
                  setName(u.name);
                  setCity(u.city);
                  setBio(u.bio);
                }}
                className={`flex-1 rounded-md border py-2 text-xs font-medium ${
                  currentUser.role === "customer"
                    ? "border-[#191919] bg-[#191919] text-[#FAF9F6]"
                    : "border-[#E8E5DF] bg-[#FAF9F6] text-[#191919]"
                }`}
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => {
                  const u = login({ email: "admin@gather.events", roleHint: "admin" });
                  setName(u.name);
                  setCity(u.city);
                  setBio(u.bio);
                }}
                className={`flex-1 rounded-md border py-2 text-xs font-medium ${
                  currentUser.role === "admin"
                    ? "border-[#A65D43] bg-[#A65D43] text-white"
                    : "border-[#E8E5DF] bg-[#FAF9F6] text-[#191919]"
                }`}
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
