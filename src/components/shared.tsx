import { useEffect, useId, useRef, type ReactNode } from "react";
import {
  X,
  Check,
  CircleHelp,
  Minus,
  ChevronDown,
} from "lucide-react";
import {
  requirements,
  allergyPresets,
  dietaryGroups,
  halalOptions,
  type Requirement,
  type Support,
} from "../types";
import { sugarCaveat, allergyCaveat, withoutRequirement } from "../utils/foodNeeds";
export const provenanceLabel = {
  independent: "Independently documented",
  reported: "Restaurant-reported",
  unknown: "Unknown",
};
export const statusLabel = {
  supported: "Supported",
  partial: "Partially supported",
  unknown: "Information unknown",
  unsupported: "Not supported",
};
export function Status({
  status,
  children,
}: {
  status: Support;
  children?: ReactNode;
}) {
  const Icon =
    status === "supported"
      ? Check
      : status === "unknown"
        ? CircleHelp
        : status === "unsupported"
          ? X
          : Minus;
  return (
    <span className={`status ${status}`}>
      <Icon size={14} />
      {children || statusLabel[status]}
    </span>
  );
}
export function Brand() {
  return (
    <span className="brand">
      <img className="brand-icon" src="/plateful-icon.svg" alt="" />
      <span>
        Plateful
        <span className="brand-sub">Dietary-aware restaurant explorer</span>
      </span>
    </span>
  );
}
export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const before = document.activeElement as HTMLElement;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      before?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`drawer ${wide ? "wide" : ""}`}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-layout">
        <header className="dialog-header">
          <div>
            <p className="eyebrow">MAKE ROOM FOR YOUR NEEDS</p>
            <h2 id="dialog-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-button"
            aria-label="Close panel without applying changes"
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
        {footer && <footer className="dialog-footer">{footer}</footer>}
      </div>
    </dialog>
  );
}
const preparationNotes = {
  vegetarian:
    "The demo checks recorded menu and ingredient information. Ask about shared grills, fryers or utensils if those matter to you.",
  vegan:
    "The demo checks for a recorded vegan option. Ask about ingredients in sauces and whether cookware is shared.",
  pescatarian:
    "The demo checks for a recorded pescatarian option. Ask whether stocks or sauces contain meat ingredients and whether cookware is shared.",
  eggFree:
    "This filter checks for egg ingredients in the recorded recipe. Select Egg in the allergy section to also check handling information.",
  halal:
    "The demo checks for a recorded halal claim. Use the separate filters for certified halal meat and alcohol-free preparation.",
  kosher:
    "Check the meal’s evidence for kosher documentation and whether it covers preparation and equipment.",
  certifiedHalal:
    "This filter checks for an independent halal meat certificate in the meal’s evidence.",
  noAlcohol:
    "This filter checks whether the recipe and preparation notes exclude alcohol, including in sauces.",
  glutenFree:
    "Gluten-free options describe menu information. Cross-contact and celiac-safe preparation are unconfirmed. Ask the restaurant about its preparation methods.",
  lowSodium:
    "The demo checks for a recorded lower-sodium option. Ask about added salt, sauces and recipe changes during preparation.",
  sugarConscious:
    `${sugarCaveat} Meal evidence shows added sugar, total sugar and total carbohydrate per portion.`,
  nutrition:
    "Nutrition information refers to the recorded portion. Changes to ingredients, sauces or serving size can change those figures.",
} satisfies Partial<Record<Requirement, string>>;

function PreparationGuidance({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <div className="preparation-guidance" id={id}>
      <strong>Ingredients and preparation are separate.</strong>
      {children}
    </div>
  );
}

export function DietPicker({
  value,
  onChange,
  prefix = "",
}: {
  value: Requirement[];
  onChange: (v: Requirement[]) => void;
  prefix?: string;
}) {
  const guidanceId = useId();
  const toggle = (key: Requirement) => {
    onChange(value.includes(key) ? withoutRequirement(value, key) : [...value, key]);
  };
  return (
    <div className="diet-picker">
      {dietaryGroups.map(({ name, keys }) => {
        const showHalalOptions = name === "Religious" && value.includes("halal");
        const availableKeys = showHalalOptions ? [...keys, ...halalOptions] : keys;
        const selected = availableKeys.filter((key) => value.includes(key));
        const groupGuidanceId = `${guidanceId}-${keys[0]}`;
        return (
          <fieldset
            key={name}
            aria-describedby={selected.length ? groupGuidanceId : undefined}
          >
            <legend>
              {prefix}
              {name}
            </legend>
            <div className="choices">
              {keys.map((key) => (
                <button
                  type="button"
                  key={key}
                  className={`choice ${value.includes(key) ? "chosen" : ""}`}
                  aria-pressed={value.includes(key)}
                  onClick={() => toggle(key)}
                >
                  {value.includes(key) && <Check size={14} />}
                  {requirements[key]}
                </button>
              ))}
            </div>
            {showHalalOptions && (
              <fieldset className="halal-options">
                <legend>Halal-specific considerations</legend>
                {halalOptions.map((key) => (
                  <label className="check-row" key={key}>
                    <input
                      type="checkbox"
                      checked={value.includes(key)}
                      onChange={() => toggle(key)}
                    />
                    <span>{requirements[key]}</span>
                  </label>
                ))}
                <small>
                  Meat certification and alcohol-free preparation are separate
                  requirements.
                </small>
              </fieldset>
            )}
            {selected.length > 0 && (
              <PreparationGuidance id={groupGuidanceId}>
                {selected.map((key) => (
                  <p key={key}>
                    <b>{requirements[key]}.</b> {preparationNotes[key]}
                  </p>
                ))}
              </PreparationGuidance>
            )}
          </fieldset>
        );
      })}
      <AllergyPicker value={value} onChange={onChange} />
    </div>
  );
}
export function AllergyPicker({
  value,
  onChange,
}: {
  value: Requirement[];
  onChange: (value: Requirement[]) => void;
}) {
  const allergyGuidanceId = useId();
  const selectedPresets = allergyPresets.filter(({ key }) => value.includes(key));
  const choices = allergyPresets.map((preset) => ({
    ...preset,
    coveredBy: selectedPresets.find(
      (selected) =>
        selected.allergens.length > preset.allergens.length &&
        preset.allergens.every((allergen) => selected.allergens.includes(allergen)),
    ),
  }));
  return (
    <fieldset
      className="allergy-picker"
      aria-describedby={selectedPresets.length ? allergyGuidanceId : undefined}
    >
      <legend>Allergies & ingredients to avoid</legend>
      <p className="helper">
        Choose allergens to avoid. We check the same meal for every
        selected need.
      </p>
      <div className="choices">
        {choices.map(({ key, label, coveredBy }) => {
          const selected = value.includes(key);
          const pressed = selected || Boolean(coveredBy);
          return (
            <button
              type="button"
              key={key}
              className={`choice ${pressed ? "chosen" : ""}`}
              aria-pressed={pressed}
              aria-disabled={coveredBy ? true : undefined}
              title={coveredBy ? `Included in ${coveredBy.label}` : undefined}
              onClick={() => {
                if (coveredBy) return;
                onChange(selected ? value.filter((item) => item !== key) : [...value, key]);
              }}
            >
              {pressed && <Check size={14} aria-hidden="true" />}
              {label}
              {coveredBy && (
                <small className="allergy-coverage">
                  Included<span className="sr-only"> in {coveredBy.label}</span>
                </small>
              )}
            </button>
          );
        })}
      </div>
      <p className="helper">
        All nuts includes peanuts and all tree nuts. Sesame is separate.
        The Egg filter checks ingredients and handling information.
      </p>
      {choices.some(({ coveredBy }) => coveredBy) && (
        <p className="helper">
          To remove an option marked Included, turn off the broader filter first.
        </p>
      )}
      {selectedPresets.length > 0 && (
        <PreparationGuidance id={allergyGuidanceId}>
          <p>
            Strict needs recorded ingredient exclusions and documented
            handling. Flexible can include unconfirmed handling, clearly
            marked. Known-containing meals never qualify.
          </p>
          <small>{allergyCaveat}</small>
        </PreparationGuidance>
      )}
    </fieldset>
  );
}
export function ProfileRequirements({ value }: { value: Requirement[] }) {
  return value.length ? (
    <ul className="profile-restrictions" role="list">
      {value.map((requirement) => <li key={requirement}>{requirements[requirement]}</li>)}
    </ul>
  ) : (
    <p className="dietary-empty">No restrictions saved</p>
  );
}
export function Disclosure({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details>
      <summary>
        {title}
        <ChevronDown size={18} />
      </summary>
      <div className="disclosure-content">{children}</div>
    </details>
  );
}
export function FoodArt({
  kind,
  color,
  label,
}: {
  kind: string;
  color: string;
  label: string;
}) {
  const photos: Record<string, string> = {
    bowl: "harvest-bowl",
    curry: "curry",
    noodles: "pasta",
    plate: "mezze",
    chinese: "demo-wok",
    japanese: "demo-sushi",
    korean: "demo-bibimbap",
    pizza: "demo-pizza",
    burger: "demo-burger",
    cafe: "demo-coffee",
    "bubble-tea": "demo-bubble-tea",
  };
  return (
    <img
      className="food-art food-photo"
      src={`/images/${photos[kind] || "harvest-bowl"}.jpg`}
      alt={`Illustrative image of ${label}`}
      loading="lazy"
      style={{ backgroundColor: color }}
    />
  );
}
