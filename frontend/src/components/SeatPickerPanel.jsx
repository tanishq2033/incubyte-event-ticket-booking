import { ArrowLeft } from "lucide-react";
import { formatCurrency } from "../utils/format.js";

export default function SeatPickerPanel({
  section,
  ticketCount,
  selectedSeats,
  onToggleSeat,
  onBackToSections,
  onProceedToCheckout,
}) {
  const rows = [...new Set(section.seats.map((s) => s.row))];
  const ready = selectedSeats.length === ticketCount;
  const total = section.price * ticketCount;

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <button
          type="button"
          onClick={onBackToSections}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#77736E] hover:text-[#191919]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All sections
        </button>

        <div className="mt-3 flex items-start justify-between gap-3 border-b border-[#E8E5DF] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-sm border border-[#191919]/15"
                style={{ backgroundColor: section.fill }}
              />
              <span className="text-xs font-medium uppercase tracking-wider text-[#77736E]">
                {section.tier}
              </span>
            </div>
            <h2 className="mt-1 text-xl font-medium text-[#191919]">{section.name}</h2>
          </div>

          <div className="text-right">
            <p className="text-base font-semibold text-[#191919]">
              {formatCurrency(section.price)}
            </p>
            <p className="text-xs text-[#77736E]">per ticket</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-[#77736E]">
            <span>
              Select <strong className="text-[#191919]">{ticketCount}</strong>{" "}
              {ticketCount === 1 ? "seat" : "seats"}
            </span>
            <span>
              {selectedSeats.length} / {ticketCount} chosen
            </span>
          </div>

          {/* Stage Direction Indicator */}
          <div className="mt-3 rounded bg-[#FAF9F6] py-1.5 text-center text-[10px] font-medium uppercase tracking-[0.18em] text-[#9B968F]">
            Stage this way
          </div>

          {/* Interactive Seat Grid */}
          <div className="mt-4 space-y-2.5">
            {rows.map((rowLabel) => {
              const rowSeats = section.seats.filter((s) => s.row === rowLabel);
              return (
                <div key={rowLabel} className="flex items-center gap-2">
                  <span className="w-5 text-xs font-medium text-[#77736E]">{rowLabel}</span>
                  <div className="grid flex-1 grid-cols-8 gap-1.5 sm:grid-cols-10">
                    {rowSeats.map((seat) => {
                      const isSelected = selectedSeats.includes(seat.label);
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={!seat.available}
                          onClick={() => onToggleSeat(seat.label)}
                          aria-pressed={isSelected}
                          aria-label={`Seat ${seat.label} ${
                            !seat.available ? "unavailable" : isSelected ? "selected" : "available"
                          }`}
                          className={`flex h-8 items-center justify-center rounded border text-[11px] font-medium transition-colors ${
                            !seat.available
                              ? "cursor-not-allowed border-[#E8E5DF] bg-[#EFECE6] text-[#C5C0B8]"
                              : isSelected
                                ? "border-[#A65D43] bg-[#A65D43] text-white"
                                : "border-[#CFCAC0] bg-white text-[#191919] hover:border-[#A65D43]"
                          }`}
                        >
                          {seat.number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-4 text-[11px] text-[#77736E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-[#CFCAC0] bg-white" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-[#A65D43]" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-[#E8E5DF] bg-[#EFECE6]" />
              Occupied
            </span>
          </div>
        </div>
      </div>

      {/* Selected Section Footer CTA */}
      <div className="mt-6 border-t border-[#E8E5DF] pt-4">
        <div className="flex items-center justify-between text-xs text-[#77736E]">
          <span>Selected seats</span>
          <span className="font-mono font-medium text-[#191919]">
            {selectedSeats.length > 0 ? selectedSeats.join(", ") : "None"}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <span className="text-sm text-[#77736E]">
            {ticketCount} × {formatCurrency(section.price)}
          </span>
          <span className="text-lg font-semibold text-[#191919]">{formatCurrency(total)}</span>
        </div>

        <button
          type="button"
          disabled={!ready}
          onClick={onProceedToCheckout}
          className="mt-4 w-full rounded-md bg-[#A65D43] py-3 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36] disabled:cursor-not-allowed disabled:bg-[#E8E5DF] disabled:text-[#77736E]"
        >
          {ready
            ? "Continue to Booking Review"
            : `Select ${ticketCount - selectedSeats.length} more seat${
                ticketCount - selectedSeats.length === 1 ? "" : "s"
              }`}
        </button>
      </div>
    </div>
  );
}
