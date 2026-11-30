import type { MouseEvent } from "react";
import { ArrowUpRight, Check, CircleHelp, Heart, Star } from "lucide-react";
import { requirements, type Result } from "../types";
import { FoodArt, Status, provenanceLabel, statusLabel } from "./shared";
export default function RestaurantCard({
  result,
  saved,
  selected,
  onSave,
  onOpen,
}: {
  result: Result;
  saved: boolean;
  selected: boolean;
  onSave: () => void;
  onOpen: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const r = result.restaurant;
  const sugarMeal = result.diners.find((d) =>
    d.diner.requirements.includes("sugarConscious"),
  )?.bestMeal;
  const relevant = result.diners
    .flatMap((d) => d.requirements)
    .filter(
      (r, i, all) =>
        all.findIndex((x) => x.requirement === r.requirement) === i,
    )
    .slice(0, 3);
  const fullMains = new Set(
    result.diners.flatMap((d) => d.meals.map((m) => m.id)),
  ).size;
  const vegetarianMains = r.meals.filter(
    (meal) => meal.main && meal.claims.vegetarian.support === "supported",
  ).length;
  return (
    <article
      id={`card-${r.id}`}
      className={`restaurant-card ${selected ? "selected" : ""}`}
      aria-current={selected || undefined}
    >
      <div className="card-visual">
        <FoodArt kind={r.art} color={r.color} label={r.cuisine + " food"} />
        <span className={`match-badge ${result.status}`}>
          {result.status === "full" ? <Check size={13} aria-hidden="true" /> : <CircleHelp size={13} aria-hidden="true" />}
          {result.status === "full" ? "Full match" : "Needs information"}
        </span>
        <button
          type="button"
          className={`save-button ${saved ? "saved" : ""}`}
          onClick={onSave}
          aria-label={`${saved ? "Remove" : "Save"} ${r.name} ${saved ? "from" : "to"} your Saved list`}
          aria-pressed={saved}
        >
          <Heart size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
      <div className="card-content">
        <h3>{r.name}</h3>
        <p className="restaurant-meta">
          <span className="card-rating" aria-label={`Demo rating ${r.rating.toFixed(1)} out of 5`}>
            <Star size={12} fill="currentColor" aria-hidden="true" />
            {r.rating.toFixed(1)}
          </span>
          <span aria-hidden="true">·</span> {result.distance.toFixed(1)} km
          <span aria-hidden="true">·</span> {r.cuisine}
        </p>
        {relevant.length > 0 ? (
          <div className="card-diet-details">
            {relevant.map((item) => (
              <Status status={item.support} key={item.requirement}>
                <span>
                  {requirements[item.requirement]}
                  <span className="sr-only"> · {statusLabel[item.support]} · {provenanceLabel[item.claim.provenance]}</span>
                </span>
              </Status>
            ))}
          </div>
        ) : vegetarianMains > 0 && (
          <div className="card-diet-details">
            <Status status="supported">Vegetarian options</Status>
          </div>
        )}
        <p className="card-description">{r.description}</p>
        {sugarMeal?.nutritionFacts && (
          <p className="card-nutrition-note">
            {sugarMeal.nutritionFacts.addedSugars} g added sugar ·{" "}
            {sugarMeal.nutritionFacts.totalCarbs} g carbs
            <br />
            <small>Per demo portion of {sugarMeal.name}</small>
          </p>
        )}
        <div className="card-match-summary">
          <p>
            {result.total
              ? `${result.supported} of ${result.total} requirements supported`
              : `${fullMains} main-course ${fullMains === 1 ? "option" : "options"}`}
            {result.total > 0 && (fullMains > 0
              ? ` · ${fullMains} supported ${fullMains === 1 ? "main" : "mains"}`
              : " · No fully supported main confirmed")}
          </p>
          {result.diners.length > 1 && <p>Group menu estimate ${result.estimate}</p>}
        </div>
        <div className="card-bottom">
          <span className="card-price">${r.price[0]}–${r.price[1]} <small>/ person</small></span>
          <button
            type="button"
            id={`restaurant-details-${r.id}`}
            className="details-button"
            aria-label={`View details for ${r.name}`}
            onClick={onOpen}
          >
            View details
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
