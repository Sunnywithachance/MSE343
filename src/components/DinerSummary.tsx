import { useState } from "react";
import { ChevronDown, Pencil, UserRound, X } from "lucide-react";
import { requirements, type Diner, type Requirement } from "../types";
import { ProfileRequirements } from "./shared";

export default function DinerSummary({
  diners,
  onEdit,
  onRemove,
}: {
  diners: Diner[];
  onEdit: (index: number, trigger: HTMLButtonElement) => void;
  onRemove: (index: number, requirement: Requirement) => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex = selectedIndex < diners.length ? selectedIndex : 0;
  if (activeIndex !== selectedIndex) setSelectedIndex(activeIndex);

  const entries = diners.map((diner, index) => ({
    index,
    name: diner.label.trim() || `Person ${index + 1}`,
    filters: diner.requirements,
  }));
  const active = entries[activeIndex];
  if (!active) return null;
  const isProfile = activeIndex === 0;
  const otherGuests = entries.filter(({ index }) => index > 0 && index !== activeIndex);

  return (
    <div className="diner-summary">
      <div className="diner-selectors" role="group" aria-label="Choose a diner">
        {entries.map(({ index, name, filters }) => (
          <button
            type="button"
            className="diner-selector"
            key={index}
            aria-pressed={index === activeIndex}
            aria-controls="selected-diner-filters"
            onClick={() => setSelectedIndex(index)}
          >
            <UserRound size={18} aria-hidden="true" />
            <strong>{name}</strong>
            <span>{filters.length} {filters.length === 1 ? "filter" : "filters"}</span>
          </button>
        ))}
      </div>

      <section id="selected-diner-filters" className="diner-filter-panel" aria-labelledby="selected-diner-heading">
        <div className="diner-filter-heading">
          <h3 id="selected-diner-heading">
            {isProfile ? "My dietary filters" : `${active.name}’s dietary filters`}
          </h3>
          <button
            type="button"
            className="secondary diner-filter-edit"
            aria-label={isProfile ? "Edit my dietary profile" : `Edit ${active.name}’s dietary filters`}
            aria-haspopup="dialog"
            onClick={(event) => onEdit(activeIndex, event.currentTarget)}
          >
            <Pencil size={15} aria-hidden="true" />
            Edit
          </button>
        </div>
        {isProfile ? (
          <ProfileRequirements value={active.filters} />
        ) : active.filters.length ? (
          <div className="active-dietary-list" role="group" aria-label={`Remove ${active.name}’s dietary filters`}>
            {active.filters.map((requirement) => (
              <span className="chip dietary" key={requirement}>
                <span>{requirements[requirement]}</span>
                <button
                  type="button"
                  className="dietary-chip-remove"
                  aria-label={`Remove ${active.name}: ${requirements[requirement]} filter`}
                  onClick={() => onRemove(activeIndex, requirement)}
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="dietary-empty">No restrictions</p>
        )}
      </section>

      {otherGuests.length > 0 && (
        <details className="other-guests">
          <summary aria-labelledby="other-guests-heading">
            <ChevronDown size={17} aria-hidden="true" />
            <strong id="other-guests-heading">Other guests ({otherGuests.length})</strong>
            <span className="other-guest-previews" aria-hidden="true">
              {otherGuests.slice(0, 3).map(({ index, name, filters }) => (
                <span className="other-guest-preview" key={index}>
                  <strong>{name}:</strong> {filters.slice(0, 2).map((key) => requirements[key]).join(", ") || "No restrictions"}
                  {filters.length > 2 && `, +${filters.length - 2} more`}
                </span>
              ))}
              {otherGuests.length > 3 && <span>+{otherGuests.length - 3} more</span>}
            </span>
          </summary>
          <ul className="other-guest-list">
            {otherGuests.map(({ index, name, filters }) => (
              <li key={index}>
                <strong>{name}:</strong> {filters.map((key) => requirements[key]).join(", ") || "No restrictions"}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
