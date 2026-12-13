import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { CATEGORIES } from "../data/mockData.js";
import { useGather } from "../context/GatherContext.jsx";
import { formatDateTimeInput } from "../utils/format.js";

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { events, currentUser, createEvent, updateEvent } = useGather();

  const existing = isEdit ? events.find((e) => e.id === id) : null;

  const [form, setForm] = useState({
    eventCode: "",
    name: "",
    category: CATEGORIES[0],
    venue: "",
    eventDatetime: "",
    ticketPrice: "45",
    totalSeats: "40",
  });
  const [error, setError] = useState("");

  const [originalForm, setOriginalForm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!existing) return;
    const draft = {
      eventCode: existing.eventCode,
      name: existing.name,
      category: existing.category,
      venue: existing.venue,
      eventDatetime: formatDateTimeInput(existing.eventDatetime),
      ticketPrice: String(existing.ticketPrice),
      totalSeats: String(existing.availableSeats),
    };
    setForm(draft);
    setOriginalForm(draft);
  }, [existing?.id]);

  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Admin access required</h1>
        <Link
          to="/admin"
          className="mt-5 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6]"
        >
          Go to Admin Studio
        </Link>
      </div>
    );
  }

  if (isEdit && !existing) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-medium text-[#191919]">Event not found</h1>
        <Link
          to="/admin"
          className="mt-5 inline-block rounded-md bg-[#191919] px-5 py-2.5 text-sm font-medium text-[#FAF9F6]"
        >
          Back to Admin Dashboard
        </Link>
      </div>
    );
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.eventCode.trim() || !form.name.trim() || !form.venue.trim() || !form.eventDatetime) {
      setError("Please complete all required fields.");
      return;
    }
    if (Number(form.ticketPrice) < 0 || Number.isNaN(Number(form.ticketPrice))) {
      setError("Ticket price must be zero or greater.");
      return;
    }
    if (!Number.isInteger(Number(form.totalSeats)) || Number(form.totalSeats) < 0) {
      setError("Available seats must be a non-negative whole number.");
      return;
    }

    setBusy(true);
    const result = isEdit ? await updateEvent(existing.id, form, originalForm) : await createEvent(form);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    navigate("/admin");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-xs text-[#77736E] hover:text-[#191919]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Admin Dashboard
      </Link>

      <div className="mt-4 border-b border-[#E8E5DF] pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
          {isEdit ? "Edit Listing" : "New Listing"}
        </p>
        <h1 className="mt-1.5 text-3xl font-medium tracking-tight text-[#191919]">
          {isEdit ? `Update "${existing.name}"` : "Create a new event"}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="grid grid-cols-1 gap-6 rounded-md border border-[#E8E5DF] bg-white p-6 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Event title *</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="Evening String Quartet at Alder Hall"
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">
              Unique event code *
            </span>
            <input
              type="text"
              required
              value={form.eventCode}
              onChange={(e) => updateField("eventCode", e.target.value)}
              placeholder="MUS-405"
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 font-mono text-sm uppercase text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Category *</span>
            <select
              value={form.category}
              onChange={(e) => updateField("category", e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            >
              {[...new Set([...CATEGORIES, form.category])].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Venue name *</span>
            <input
              type="text"
              required
              value={form.venue}
              onChange={(e) => updateField("venue", e.target.value)}
              placeholder="The Conservatory Hall"
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">
              Date &amp; time *
            </span>
            <input
              type="datetime-local"
              required
              value={form.eventDatetime}
              onChange={(e) => updateField("eventDatetime", e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">
              Ticket price (USD) *
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={form.ticketPrice}
              onChange={(e) => updateField("ticketPrice", e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">
              Available seats *
            </span>
            <input
              type="number"
              min="0"
              step="1"
              required
              value={form.totalSeats}
              onChange={(e) => updateField("totalSeats", e.target.value)}
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] focus:border-[#A65D43] focus:outline-none"
            />
            {isEdit && existing && (
              <span className="mt-1 block text-[11px] text-[#77736E]">
                Currently {existing.availableSeats} seats available.
              </span>
            )}
          </label>

        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[#9E3F2B]/30 bg-[#9E3F2B]/10 px-4 py-3 text-sm text-[#9E3F2B]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            to="/admin"
            className="rounded-md border border-[#E8E5DF] bg-white px-5 py-2.5 text-center text-sm font-medium text-[#191919] hover:bg-[#FAF9F6]"
          >
            Cancel
          </Link>
          <button
            type="submit" disabled={busy || (isEdit && !originalForm)}
            className="rounded-md bg-[#A65D43] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36]"
          >
            {isEdit ? "Save Changes" : "Publish Event"}
          </button>
        </div>
      </form>
    </div>
  );
}
