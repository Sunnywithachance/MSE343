import { useEffect, useId, useRef, useState } from "react";
import {
  UserRound,
  UsersRound,
  MapPin,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  Info,
} from "lucide-react";
import type { Filters, Profile } from "../types";
import { origins } from "../data/restaurants";
import {
  defaultFilters,
  filterRestaurants,
  validateFilters,
  withProfileDiner,
} from "../utils/engine";
import { restaurants } from "../data/restaurants";
import { DietPicker, Modal, ProfileRequirements } from "./shared";
export function EvidenceControls({
  value,
  onChange,
}: {
  value: Filters;
  onChange: (f: Filters) => void;
}) {
  const helpId = useId();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!helpOpen) return;
    const dismissHelp = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setHelpOpen(false);
    };
    window.addEventListener("keydown", dismissHelp, true);
    return () => window.removeEventListener("keydown", dismissHelp, true);
  }, [helpOpen]);

  return (
    <>
      <fieldset>
        <legend className="evidence-policy-legend">
          <ShieldCheck size={17} /> Evidence policy
          <span
            className="evidence-help"
            onMouseEnter={() => setHelpOpen(true)}
            onMouseLeave={() => setHelpOpen(false)}
          >
            <button
              type="button"
              className="evidence-help-button"
              aria-label="About evidence policy"
              aria-describedby={helpId}
              onFocus={() => setHelpOpen(true)}
              onBlur={() => setHelpOpen(false)}
              onClick={() => setHelpOpen(true)}
            >
              <Info size={17} aria-hidden="true" />
            </button>
            <span className="evidence-help-tooltip" id={helpId} role="tooltip" hidden={!helpOpen}>
              <span>Evidence policy controls which sources can confirm a dietary match. It works alongside Strict or Flexible matching.</span>
            </span>
          </span>
        </legend>
        <label className="radio-card">
          <input
            type="radio"
            name="evidence-policy"
            checked={!value.independent}
            onChange={() => onChange({ ...value, independent: false })}
          />
          <span>
            <strong>Include restaurant reports</strong>
            <small>Restaurant statements can count toward a full match. This can show more places.</small>
          </span>
        </label>
        <label className="radio-card">
          <input
            type="radio"
            name="evidence-policy"
            checked={value.independent}
            onChange={() => onChange({ ...value, independent: true })}
          />
          <span>
            <strong>Require independent evidence</strong>
            <small>Only independently documented evidence can confirm a match. Restaurant reports may appear as unconfirmed in Flexible results.</small>
          </span>
        </label>
      </fieldset>
      <fieldset>
        <legend>How closely should results match?</legend>
        <div className="mode-cards">
          {[true, false].map((strict) => (
            <button
              type="button"
              key={String(strict)}
              className={
                value.strict === strict ? "mode-card active" : "mode-card"
              }
              aria-pressed={value.strict === strict}
              onClick={() => onChange({ ...value, strict })}
            >
              <strong>{strict ? "Strict" : "Flexible"}</strong>
              <small>
                {strict
                  ? "Enough evidence for every selected requirement."
                  : "Also include partial or unconfirmed options, shown separately."}
              </small>
            </button>
          ))}
        </div>
        <small>
          Strict describes available evidence. It is not a medical or religious
          safety guarantee.
        </small>
      </fieldset>
    </>
  );
}
export type FilterFocusTarget = number | null;

export default function FilterDrawer({
  applied,
  profile,
  onApply,
  onClose,
  onSave,
  focusTarget = null,
}: {
  focusTarget?: FilterFocusTarget;
  applied: Filters;
  profile: Profile;
  onApply: (f: Filters) => void;
  onClose: () => void;
  onSave: (f: Filters) => void;
}) {
  const [draft, setDraft] = useState<Filters>(() => structuredClone(applied));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const saveHelpId = useId();
  const personalMode = useRef<HTMLButtonElement>(null);
  const groupMode = draft.mode === "group";
  const targetDiner = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (focusTarget === null) return;
    const frame = requestAnimationFrame(() => {
      const diner = targetDiner.current;
      if (!diner) return;
      diner.open = true;
      const summary = diner.querySelector("summary");
      summary?.scrollIntoView({ block: "start" });
      summary?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusTarget]);
  const patch = (p: Partial<Filters>) => {
    setDraft((d) => ({ ...d, ...p }));
    setSaved(false);
    setError("");
  };
  const count = filterRestaurants(restaurants, draft).length;
  const setCount = (n: number) => {
    const count = Math.max(1, Math.min(20, n || 1));
    patch({
      diners: Array.from(
        { length: count },
        (_, i) =>
          draft.diners[i] ?? { label: `Person ${i + 1}`, requirements: [] },
      ),
    });
  };
  return (
    <Modal
      title="Filter this search"
      subtitle="Find restaurants that work for your needs."
      onClose={onClose}
      footer={
        <>
          <button
            className="text-button"
            onClick={() => {
              setDraft(defaultFilters());
              setError("");
            }}
          >
            <RotateCcw size={15} />
            Reset
          </button>
          <button
            className="primary"
            onClick={() => {
              const issue = validateFilters(draft);
              if (issue) setError(issue);
              else onApply(draft);
            }}
          >
            Show {count} matching restaurants
            <ArrowRight size={17} />
          </button>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </>
      }
    >
      <section className="filter-section">
        <h3>
          <span>01</span> Who’s joining?
        </h3>
        <div className="segmented">
          <button
            ref={personalMode}
            className={groupMode ? "personal-save-option" : "active"}
            aria-pressed={!groupMode}
            onClick={() => patch({ mode: "personal" })}
          >
            <UserRound size={17} />
            Just for me
          </button>
          <button
            className={draft.mode === "group" ? "active" : ""}
            aria-pressed={groupMode}
            onClick={() => patch({
              mode: "group",
              diners: withProfileDiner(draft.diners, profile),
            })}
          >
            <UsersRound size={17} />
            Planning for a group
          </button>
        </div>
        <p className="helper">
          {draft.mode === "personal"
            ? "One main course must meet all your selected meal requirements together."
            : "Different diners can have different meals. We check each person separately."}
        </p>
        {draft.mode === "group" && (
          <div className="field diner-counter">
            <span id="diner-count-label">Number of diners</span>
            <output
              className="diner-count-value"
              aria-labelledby="diner-count-label"
              aria-live="polite"
            >
              {draft.diners.length}
            </output>
            <div
              className="diner-count-buttons"
              role="group"
              aria-label="Adjust number of diners"
            >
              <button
                type="button"
                className="secondary"
                aria-label="Remove one diner"
                disabled={draft.diners.length <= 1}
                onClick={() => setCount(draft.diners.length - 1)}
              >
                −
              </button>
              <button
                type="button"
                className="secondary"
                aria-label="Add one diner"
                disabled={draft.diners.length >= 20}
                onClick={() => setCount(draft.diners.length + 1)}
              >
                +
              </button>
            </div>
            <small>Choose between 1 and 20 diners.</small>
          </div>
        )}
      </section>
      <section className="filter-section">
        <h3>
          <span>02</span> Dietary needs
        </h3>
        {draft.mode === "personal" ? (
          <DietPicker
            value={draft.requirements}
            onChange={(requirements) => patch({ requirements })}
          />
        ) : (
          draft.diners.map((diner, i) => (
            <details
              className={i === 0 ? "diner profile-diner" : "diner"}
              key={i}
              name="group-diners"
              ref={focusTarget === i ? targetDiner : undefined}
            >
              <summary>
                <span className="diner-summary-name">
                  {diner.label || `Person ${i + 1}`}
                </span>
                <small>
                  {i === 0
                    ? "From your profile"
                    : diner.requirements.length
                    ? `${diner.requirements.length} selected`
                    : "No specified restrictions"}
                </small>
                <ChevronDown
                  className="diner-chevron"
                  size={18}
                  aria-hidden="true"
                />
              </summary>
              {i === 0 ? (
                <div className="disclosure-content">
                  <ProfileRequirements value={diner.requirements} />
                  <p className="helper profile-diner-help">
                    Edit your saved restrictions in My profile.
                  </p>
                </div>
              ) : (
                <div className="disclosure-content">
                  <label className="field">
                    Diner label
                    <input
                      maxLength={40}
                      value={diner.label}
                      onChange={(e) =>
                        patch({
                          diners: draft.diners.map((d, j) =>
                            j === i ? { ...d, label: e.target.value } : d,
                          ),
                        })
                      }
                    />
                  </label>
                  <DietPicker
                    value={diner.requirements}
                    onChange={(requirements) =>
                      patch({
                        diners: draft.diners.map((d, j) =>
                          j === i ? { ...d, requirements } : d,
                        ),
                      })
                    }
                  />
                </div>
              )}
            </details>
          ))
        )}
      </section>
      <section className="filter-section">
        <h3>
          <span>03</span> Confidence & evidence
        </h3>
        <EvidenceControls value={draft} onChange={setDraft} />
        <p className="helper">
          All documentation and claims are simulated prototype data.
        </p>
      </section>
      <section className="filter-section">
        <h3>
          <span>04</span> Location & distance
        </h3>
        <label className="field">
          <span>
            <MapPin size={15} />
            Searching near
          </span>
          <select
            value={draft.origin}
            onChange={(e) =>
              patch({ origin: e.target.value as Filters["origin"] })
            }
          >
            {Object.entries(origins).map(([key, v]) => (
              <option value={key} key={key}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <label className="range-label" htmlFor="radius">
          Maximum distance<strong>{draft.radius} km</strong>
        </label>
        <input
          id="radius"
          type="range"
          min="1"
          max="20"
          value={draft.radius}
          onChange={(e) => patch({ radius: +e.target.value })}
        />
        <div className="range-ends">
          <span>1 km</span>
          <span>20 km</span>
        </div>
      </section>
      <section className="save-preferences">
        <strong>Make these your usual preferences?</strong>
        <p>
          Saving is explicit. Applying temporary filters never changes your
          profile.
        </p>
        <button
          className="secondary"
          disabled={groupMode}
          aria-describedby={groupMode ? saveHelpId : undefined}
          onClick={() => {
            onSave(draft);
            setSaved(true);
          }}
        >
          {saved ? "Preferences saved" : "Save preferences"}
        </button>
        {groupMode && (
          <div className="save-preferences-help" id={saveHelpId}>
            <p>
              To save personal preferences, select <strong>Just for me</strong> under Who’s joining?
              To use your group’s filters, choose <strong>Show matching restaurants</strong>.
            </p>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                patch({ mode: "personal" });
                personalMode.current?.focus();
              }}
            >
              Switch to Just for me
            </button>
          </div>
        )}
      </section>
    </Modal>
  );
}
