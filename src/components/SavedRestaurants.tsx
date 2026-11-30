import { ArrowRight, Copy, Heart, Share2, X } from "lucide-react";
import { restaurants } from "../data/restaurants";
import type { Filters } from "../types";
import { evaluateRestaurant } from "../utils/engine";

export default function SavedRestaurants({
  shortlist,
  filters,
  shareText,
  onShare,
  onRemove,
  onOpen,
  onDiscover,
}: {
  shortlist: string[];
  filters: Filters;
  shareText: string;
  onShare: () => void;
  onRemove: (id: string) => void;
  onOpen: (id: string, focusId: string) => void;
  onDiscover: () => void;
}) {
  return (
    <main className="saved-page" aria-labelledby="saved-title" tabIndex={-1}>
      <header className="saved-heading">
        <h1 id="saved-title">Saved restaurants</h1>
        {shortlist.length > 0 && (
          <button className="primary" onClick={onShare}>
            <Share2 size={17} />
            Share or copy Saved list
          </button>
        )}
      </header>
      {shortlist.length ? (
        <>
          <p className="helper">
            Compatibility is recalculated using your current search. Saving
            does not imply suitability or availability.
          </p>
          <div className="shortlist-grid">
            {shortlist.map((id) => {
              const r = restaurants.find((r) => r.id === id);
              if (!r) return null;
              const e = evaluateRestaurant(r, filters);
              return (
                <article className="shortlist-card" key={id}>
                  <div className="section-title">
                    <h2>
                      <button
                        id={`saved-details-${id}`}
                        className="shortlist-name"
                        onClick={(event) => onOpen(id, event.currentTarget.id)}
                      >
                        {r.name}
                        <ArrowRight size={15} />
                      </button>
                    </h2>
                    <button
                      className="icon-button"
                      onClick={() => onRemove(id)}
                      aria-label={`Remove ${r.name} from your Saved list`}
                    >
                      <X size={17} />
                    </button>
                  </div>
                  <p>
                    {e.distance.toFixed(1)} km · ${r.price[0]}–${r.price[1]}{" "}
                    per person
                  </p>
                  <span className={`match-badge ${e.status}`}>
                    {e.status === "full"
                      ? "Full match"
                      : e.status === "partial"
                        ? "Needs information"
                        : "Does not match current filters"}
                  </span>
                  <p>{e.supported} of {e.total} requirements supported</p>
                  {filters.mode === "group" && (
                    <p>
                      {filters.diners.length} diners · ${e.estimate}{" "}
                      conservative menu estimate · Capacity {r.capacity}
                    </p>
                  )}
                  {e.reasons.map((reason) => (
                    <p className="warning-text" key={reason}>
                      {reason}
                    </p>
                  ))}
                </article>
              );
            })}
          </div>
          {shareText && (
            <label className="field">
              Copy your Saved list
              <textarea
                aria-label="Saved list text to copy"
                rows={10}
                readOnly
                value={shareText}
                onFocus={(e) => e.target.select()}
              />
              <span>
                <Copy size={14} />
                Select the text and use your device’s Copy action.
              </span>
            </label>
          )}
        </>
      ) : (
        <div className="empty-state">
          <span>
            <Heart size={32} aria-hidden="true" />
          </span>
          <h2>No saved restaurants yet</h2>
          <p>Use the heart on a restaurant card to save it for comparison.</p>
          <button className="secondary" onClick={onDiscover}>
            Explore restaurants
          </button>
        </div>
      )}
    </main>
  );
}
