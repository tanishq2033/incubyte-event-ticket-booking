import { X } from "lucide-react";
import { useGather } from "../context/GatherContext.jsx";

export default function Toast() {
  const { toast, dismissToast } = useGather();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-4 rounded-md border border-[#333333] bg-[#191919] px-4 py-3 text-sm text-[#FAF9F6] shadow-md"
    >
      <span className="leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="shrink-0 text-[#BDB8B0] hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
