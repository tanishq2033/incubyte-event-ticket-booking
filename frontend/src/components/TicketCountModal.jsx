import { useEffect, useState } from "react";
import { X } from "lucide-react";

const TICKET_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function TicketCountModal({
  open,
  initialCount = 2,
  maxAvailable = 10,
  canDismiss = true,
  onProceed,
  onClose,
}) {
  const cappedMax = Math.max(1, Math.min(10, maxAvailable));
  const [selected, setSelected] = useState(Math.min(initialCount || 2, cappedMax));

  useEffect(() => {
    setSelected(Math.min(initialCount || 2, cappedMax));
  }, [initialCount, cappedMax, open]);

  useEffect(() => {
    if (!open || !canDismiss) return;
    function onKey(e) {
      if (e.key === "Escape") onClose?.();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, canDismiss, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-count-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[#E8E5DF] bg-white p-6 shadow-lg sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#77736E]">Before you go!</p>
            <h2
              id="ticket-count-title"
              className="mt-1 text-xl font-medium tracking-tight text-[#191919]"
            >
              Select number of tickets
            </h2>
          </div>
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ticket selector"
              className="rounded p-1 text-[#77736E] hover:bg-[#FAF9F6] hover:text-[#191919]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2.5">
          {TICKET_NUMBERS.map((num) => {
            const disabled = num > maxAvailable;
            const isActive = selected === num && !disabled;
            return (
              <button
                key={num}
                type="button"
                disabled={disabled}
                onClick={() => setSelected(num)}
                aria-pressed={isActive}
                className={`flex h-11 items-center justify-center rounded-md border text-sm font-medium transition-colors ${
                  isActive
                    ? "border-[#191919] bg-[#191919] text-[#FAF9F6]"
                    : disabled
                      ? "cursor-not-allowed border-[#E8E5DF] bg-[#FAF9F6] text-[#C5C0B8]"
                      : "border-[#E8E5DF] bg-white text-[#191919] hover:border-[#A65D43]"
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        {maxAvailable < 10 && maxAvailable > 0 && (
          <p className="mt-3 text-xs text-[#77736E]">
            Up to {maxAvailable} {maxAvailable === 1 ? "seat" : "seats"} remaining for this event.
          </p>
        )}

        <button
          type="button"
          onClick={() => onProceed(selected)}
          disabled={maxAvailable < 1}
          className="mt-6 w-full rounded-md bg-[#A65D43] py-3 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36] disabled:cursor-not-allowed disabled:bg-[#E8E5DF] disabled:text-[#77736E]"
        >
          Proceed
        </button>
      </div>
    </div>
  );
}
