import { useEffect, useId, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

export default function MatchingFilterChip({
  strict,
  onOpen,
}: {
  strict: boolean;
  onOpen: () => void;
}) {
  const tooltipId = useId();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!strict) return;
    const dismissTooltip = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    window.addEventListener("keydown", dismissTooltip);
    return () => window.removeEventListener("keydown", dismissTooltip);
  }, [strict]);

  return (
    <div
      className="matching-filter"
      data-tooltip-dismissed={dismissed || undefined}
      onMouseEnter={() => setDismissed(false)}
    >
      <button
        className="chip"
        aria-describedby={strict ? tooltipId : undefined}
        aria-haspopup="dialog"
        onFocus={() => setDismissed(false)}
        onClick={onOpen}
      >
        {strict ? "Strict" : "Flexible"} matching
        <SlidersHorizontal size={12} aria-hidden="true" />
      </button>
      {strict && (
        <div className="matching-tooltip" id={tooltipId} role="tooltip">
          <span>Strict: only shows places that meet every single need</span>
        </div>
      )}
    </div>
  );
}
