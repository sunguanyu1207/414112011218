import type { OpeningStatus } from "@/types/restaurant";

interface StatusBadgeProps {
  status: OpeningStatus;
  showDetail?: boolean;
  compact?: boolean;
}

export function StatusBadge({ status, showDetail = false, compact = false }: StatusBadgeProps) {
  const styleMap = {
    open: "bg-emerald-50 text-emerald-700 border-emerald-200",
    closing_soon: "bg-amber-50 text-amber-800 border-amber-200",
    break: "bg-sky-50 text-sky-700 border-sky-200",
    closed: "bg-stone-100 text-stone-500 border-stone-200",
  };

  const dotMap = {
    open: "bg-emerald-500",
    closing_soon: "bg-amber-500 animate-pulse",
    break: "bg-sky-500",
    closed: "bg-stone-400",
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
        } ${styleMap[status.state]}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${dotMap[status.state]}`} />
        {status.label}
      </span>
      {showDetail && (
        <span className="text-xs text-stone-500">{status.detail}</span>
      )}
    </div>
  );
}
