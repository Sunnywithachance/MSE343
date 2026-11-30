import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Heart,
  Check,
  ChevronRight,
  Compass,
  LayoutGrid,
  MapPin,
  MoveHorizontal,
  Minus,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import {
  requirements,
  dietaryGroups,
  halalOptions,
  isAllergyRequirement,
  type Filters,
  type Profile,
  type Requirement,
} from "./types";
import { origins, restaurants } from "./data/restaurants";
import {
  applyProfile,
  defaultFilters,
  evaluateRestaurant,
  filterRestaurants,
  profileFromFilters,
  withProfileDiner,
} from "./utils/engine";
import {
  loadProfile,
  loadShortlist,
  readStored,
  saveShortlist,
  writeStored,
} from "./utils/storage";
import { sugarCaveat, withoutRequirement } from "./utils/foodNeeds";
import { useRestaurantNavigation } from "./utils/useRestaurantNavigation";
import { Brand, DietPicker, Modal, ProfileRequirements } from "./components/shared";
import AllergyDrawer from "./components/AllergyDrawer";
import FilterDrawer, {
  EvidenceControls,
  type FilterFocusTarget,
} from "./components/FilterDrawer";
import MatchingFilterChip from "./components/MatchingFilterChip";
import RestaurantMap from "./components/RestaurantMap";
import RestaurantCard from "./components/RestaurantCard";
import RestaurantDetails from "./components/RestaurantDetails";
import RestaurantResults, { type ResultsScroll, type ResultsView } from "./components/RestaurantResults";
import SavedRestaurants from "./components/SavedRestaurants";

const quickDietKeys: readonly Requirement[] = [
  "vegetarian",
  "vegan",
  "halal",
  "kosher",
  "glutenFree",
  "eggFree",
  "sugarConscious",
];
const quickDietIcons: Partial<Record<Requirement, string>> = {
  vegetarian: "🥗",
  vegan: "🥑",
  halal: "🥙",
  kosher: "🍽️",
  glutenFree: "🍚",
  eggFree: "🥚",
  sugarConscious: "🍓",
  pescatarian: "🐟",
  lowSodium: "🧂",
  nutrition: "📋",
  certifiedHalal: "📄",
  noAlcohol: "🚫",
};
const additionalDietKeys = dietaryGroups
  .flatMap<Requirement>(({ keys }) => keys)
  .filter((key) => !quickDietKeys.includes(key));
const groupDietaryHelp = "Dietary needs are set per person in your group filters.";

export default function App() {
  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [filters, setFilters] = useState<Filters>(() =>
    applyProfile(defaultFilters(), loadProfile()),
  );
  const [panel, setPanel] = useState<"allergies" | "filters" | "profile" | null>(null);
  const [filterFocus, setFilterFocus] = useState<FilterFocusTarget>(null);
  const [moreDietaryFilters, setMoreDietaryFilters] = useState(false);
  const [resultsView, setResultsView] = useState<ResultsView>("carousel");
  const resultsScroll = useRef<ResultsScroll>({ key: "", left: 0 });
  const { screen, showListing, goHome, openDetails } = useRestaurantNavigation();
  const [selected, setSelected] = useState<string | null>(null);
  const [shortlist, setShortlist] = useState<string[]>(loadShortlist);
  const [recent, setRecent] = useState<string[]>(() => {
    const value = readStored<unknown>("recent", []);
    return Array.isArray(value)
      ? value.filter((x) => typeof x === "string").slice(0, 5)
      : [];
  });
  const [suggestions, setSuggestions] = useState(false);
  const [toast, setToast] = useState("");
  const [shareDraft, setShareDraft] = useState<{
    text: string;
    filters: Filters;
    shortlist: string[];
  } | null>(null);
  const shareText =
    shareDraft?.filters === filters && shareDraft.shortlist === shortlist
      ? shareDraft.text
      : "";
  const results = useMemo(
    () => filterRestaurants(restaurants, filters),
    [filters],
  );
  const full = results.filter((r) => r.status === "full").length;
  const partial = results.length - full;
  const searchRef = useRef<HTMLInputElement>(null);
  const activeDietaryHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  const notifyStorage = (ok: boolean, success: string) =>
    setToast(
      ok
        ? success
        : "Browser storage is unavailable. Changes are kept for this session only.",
    );
  const saveProfile = (p: Profile) => {
    setProfile(p);
    notifyStorage(writeStored("profile", p), "Dietary preferences saved.");
  };
  const toggleSave = (id: string) => {
    const next = shortlist.includes(id)
      ? shortlist.filter((x) => x !== id)
      : [...shortlist, id];
    setShortlist(next);
    notifyStorage(
      saveShortlist(next),
      next.includes(id)
        ? "Added to your Saved list."
        : "Removed from your Saved list.",
    );
  };
  const rememberSearch = (q: string) => {
    if (q.trim()) {
      const next = [q.trim(), ...recent.filter((x) => x !== q.trim())].slice(
        0,
        5,
      );
      setRecent(next);
      writeStored("recent", next);
    }
    setSuggestions(false);
  };
  const selectMarker = (id: string) => {
    setSelected(id);
    const card = document.getElementById(`card-${id}`);
    if (!card) return;
    const carousel = card.closest<HTMLDivElement>(".results-track-carousel");
    if (carousel) {
      const offset = card.getBoundingClientRect().left - carousel.getBoundingClientRect().left;
      carousel.scrollTo({ left: carousel.scrollLeft + offset, behavior: "instant" });
      carousel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };
  const groupMode = filters.mode === "group";
  const allRequirements = groupMode
    ? filters.diners.flatMap((diner) => diner.requirements)
    : filters.requirements;
  const hasClearableRequirements = groupMode
    ? filters.diners.slice(1).some((diner) => diner.requirements.length > 0)
    : filters.requirements.length > 0;
  const showDietarySummary = groupMode || allRequirements.length > 0;
  const activeAllergyCount = allRequirements.filter(isAllergyRequirement).length;
  const allFoodActive = !groupMode && allRequirements.length === 0;
  const quickDietButton = (key: Requirement) => {
    const active = !groupMode && filters.requirements.includes(key);
    const icon = quickDietIcons[key];
    return (
      <button
        type="button"
        key={key}
        className={active ? "active" : ""}
        aria-pressed={groupMode ? undefined : active}
        disabled={groupMode}
        onClick={() => setFilters((f) => ({
          ...f,
          requirements: f.requirements.includes(key)
            ? withoutRequirement(f.requirements, key)
            : [...f.requirements, key],
        }))}
      >
        {(active || icon) && (
          <span className="quick-diet-icon" aria-hidden="true">
            {active ? <Check size={17} /> : icon}
          </span>
        )}
        {requirements[key]}
      </button>
    );
  };
  const removeRequirement = (requirement: Requirement, index: number) => {
    setFilters((f) =>
      index < 0
        ? { ...f, requirements: withoutRequirement(f.requirements, requirement) }
        : {
            ...f,
            diners: f.diners.map((d, i) =>
              i === index
                ? {
                    ...d,
                    requirements: withoutRequirement(d.requirements, requirement),
                  }
                : d,
            ),
          },
    );
  };
  const dietaryChips = (
    selected: Requirement[],
    index: number,
    dinerLabel?: string,
  ) =>
    selected.map((requirement) => {
      const label = requirements[requirement];
      return (
        <button
          key={requirement}
          className="chip dietary"
          aria-label={`Remove ${dinerLabel ? `${dinerLabel}: ` : ""}${label} filter`}
          onClick={() => {
            activeDietaryHeading.current?.focus({ preventScroll: true });
            removeRequirement(requirement, index);
          }}
        >
          <span>{label}</span>
          <X size={17} aria-hidden="true" />
        </button>
      );
    });
  const clearDietaryFilters = () => {
    setFilters((f) => ({
      ...f,
      requirements: f.mode === "group" ? f.requirements : [],
      diners: f.diners.map((diner, index) =>
        index === 0 ? diner : { ...diner, requirements: [] },
      ),
    }));
  };
  const suggestionOptions = [
    ...new Set(
      restaurants.flatMap((r) => [
        r.name,
        r.cuisine,
        ...r.meals.filter((m) => m.main).map((m) => m.name),
      ]),
    ),
  ]
    .filter((s) => s.toLowerCase().includes(filters.query.toLowerCase()))
    .slice(0, 7);
  const share = async () => {
    const text = `Plateful · Saved restaurants (fictional academic prototype)\nSearching near ${origins[filters.origin].name}\n${shortlist
      .map((id) => {
        const r = restaurants.find((r) => r.id === id)!;
        const e = evaluateRestaurant(r, filters);
        return `\n${r.name} · ${e.distance.toFixed(1)} km · $${r.price[0]}–$${r.price[1]} per person\n${e.status === "full" ? "Full match" : e.status === "partial" ? "Needs information" : "Does not match current filters"} · ${e.supported}/${e.total} requirements supported${filters.mode === "group" ? ` · Conservative group menu estimate: $${e.estimate}` : ""}\n${e.diners.map((d) => `${d.diner.label}: ${d.diner.requirements.map((k) => requirements[k]).join(", ") || "No specified restrictions"} — ${d.status === "full" ? "Supported" : d.status === "partial" ? "Unconfirmed" : "Not supported"}`).join("\n")}`;
      })
      .join(
        "\n",
      )}\n\nSimulated evidence only. Gluten-free options do not establish celiac-safe preparation. Allergy matches are not safety guarantees; confirm cross-contact handling directly. Sugar-conscious is a demo added-sugar preference, not diabetes advice. Prices exclude tax, tips, drinks and extras. No actual availability is claimed.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Plateful Saved list", text });
        setToast("Saved list shared.");
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setToast("Saved list copied. Ready to paste into Teams or email.");
    } catch {
      setShareDraft({ text, filters, shortlist });
      setToast("Select and copy your Saved list below.");
    }
  };
  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <button
            className="brand-button"
            onClick={goHome}
            aria-label="Plateful home"
          >
            <Brand />
          </button>
          <nav aria-label="Main navigation">
            <button
              className={screen.page === "discover" ? "nav-item current" : "nav-item"}
              aria-current={screen.page === "discover" ? "page" : undefined}
              onClick={() => showListing("discover")}
            >
              <Compass size={18} />
              <span>Discover</span>
            </button>
            <button
              className={screen.page === "saved" ? "header-saved current" : "header-saved"}
              aria-label="Saved restaurants"
              aria-current={screen.page === "saved" ? "page" : undefined}
              onClick={() => showListing("saved")}
            >
              <Heart size={19} />
              <span className="header-saved-label">Saved</span>
              {shortlist.length > 0 && <b>{shortlist.length}</b>}
            </button>
            <button
              className="profile-nav"
              aria-label="My profile"
              onClick={() => setPanel("profile")}
            >
              <UserRound size={17} />
              <span>My profile</span>
            </button>
          </nav>
        </div>
      </header>
      {screen.page === "details" ? (
        <RestaurantDetails
          key={screen.id}
          result={evaluateRestaurant(
            restaurants.find((r) => r.id === screen.id)!,
            filters,
          )}
          filters={filters}
          saved={shortlist.includes(screen.id)}
          backLabel={
            screen.from === "saved" ? "Back to saved restaurants" : "Back to results"
          }
          onBack={() => showListing(screen.from)}
          onSave={() => toggleSave(screen.id)}
        />
      ) : screen.page === "saved" ? (
        <SavedRestaurants
          shortlist={shortlist}
          filters={filters}
          shareText={shareText}
          onShare={share}
          onRemove={toggleSave}
          onOpen={openDetails}
          onDiscover={() => showListing("discover")}
        />
      ) : (
        <main className="discover-page" tabIndex={-1} aria-labelledby="discover-title">
          <div className="discover-hero">
            <h1 id="discover-title">Find your next favorite group dining spot</h1>
          </div>
          <div className="discover-search">
            <form
              className="search-form"
              onSubmit={(e) => {
                e.preventDefault();
                rememberSearch(filters.query);
                searchRef.current?.blur();
              }}
            >
              <Search size={21} />
              <input
                ref={searchRef}
                aria-label="Search restaurants or dishes"
                  placeholder="Search restaurants or dishes"
                value={filters.query}
                onFocus={() => setSuggestions(true)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSuggestions(false);
                }}
                onChange={(e) => {
                  setFilters({ ...filters, query: e.target.value });
                  setSuggestions(true);
                }}
              />
              {filters.query && (
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setFilters({ ...filters, query: "" });
                    searchRef.current?.focus();
                  }}
                >
                  <X size={17} />
                </button>
              )}
              <div className="search-divider" />
              <span className="search-location">
                <MapPin size={16} />
                {origins[filters.origin].name}
              </span>
              <button
                className="filter-button"
                aria-label="Filters"
                aria-haspopup="dialog"
                type="button"
                onClick={() => {
                  setSuggestions(false);
                  setPanel("filters");
                }}
              >
                <SlidersHorizontal size={18} />
                Filters
                {allRequirements.length > 0 && (
                  <b>{allRequirements.length}</b>
                )}
              </button>
            </form>
            {suggestions && (
              <div className="search-suggestions">
                <div className="section-title">
                  <h3>Search suggestions</h3>
                  <button
                    className="icon-button"
                    aria-label="Close search suggestions"
                    onClick={() => setSuggestions(false)}
                  >
                    <X size={18} />
                  </button>
                </div>
                {suggestionOptions.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setFilters({ ...filters, query: s });
                      rememberSearch(s);
                    }}
                  >
                    <Search size={15} />
                    <span>{s}</span>
                    <ArrowRight size={14} />
                  </button>
                ))}
                {!suggestionOptions.length && (
                  <p>No suggestions. Try a restaurant, dish or cuisine.</p>
                )}
                {recent.length > 0 && (
                  <>
                    <div className="section-title">
                      <h4>Recent searches</h4>
                      <button
                        className="text-button"
                        onClick={() => {
                          setRecent([]);
                          writeStored("recent", []);
                        }}
                      >
                        Clear recent searches
                      </button>
                    </div>
                    {recent.map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setFilters({ ...filters, query: s });
                          rememberSearch(s);
                        }}
                      >
                        <Search size={15} />
                        {s}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
          <section className="search-area" aria-label="Restaurant search">
            <div className="quick-dietary-controls">
              <p id="quick-dietary-help" className={groupMode ? "group-filter-help" : "sr-only"}>
                {groupMode ? groupDietaryHelp : "Combine dietary filters."}
              </p>
              <div className="discover-filter-row">
                <div
                  className={groupMode ? "quick-diets unavailable" : "quick-diets"}
                  role="group"
                  aria-label="Quick dietary filters"
                  aria-describedby="quick-dietary-help"
                  title={groupMode ? groupDietaryHelp : undefined}
                >
                  {groupMode ? (
                    <button
                      className="secondary"
                      aria-haspopup="dialog"
                      onClick={() => setPanel("filters")}
                    >
                      Edit group filters
                    </button>
                  ) : (
                    <button
                      className="secondary allergy-filter-button"
                      aria-haspopup="dialog"
                      onClick={(event) => {
                        event.currentTarget.focus({ preventScroll: true });
                        setPanel("allergies");
                      }}
                    >
                      <ShieldAlert size={17} aria-hidden="true" />
                      Allergy filters
                      {activeAllergyCount > 0 && (
                        <span className="allergy-filter-count">
                          {activeAllergyCount}<span className="sr-only"> active</span>
                        </span>
                      )}
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    className={allFoodActive ? "active" : ""}
                    aria-pressed={groupMode ? undefined : allFoodActive}
                    disabled={groupMode}
                    onClick={clearDietaryFilters}
                  >
                    <span className="quick-diet-icon" aria-hidden="true">
                      {allFoodActive ? <Check size={17} /> : "🍽️"}
                    </span>
                    All food
                  </button>
                  {quickDietKeys.map(quickDietButton)}
                </div>
                {!groupMode && (
                  <button
                    type="button"
                    className="quick-more"
                    aria-label={moreDietaryFilters ? "Fewer dietary filters" : "More dietary filters"}
                    aria-expanded={moreDietaryFilters}
                    aria-controls="more-dietary-filters"
                    onClick={() => setMoreDietaryFilters((open) => !open)}
                  >
                    <span className="quick-diet-icon" aria-hidden="true">
                      {moreDietaryFilters ? <Minus size={18} /> : <Plus size={18} />}
                    </span>
                    {moreDietaryFilters ? "Fewer" : "More"}
                  </button>
                )}
              </div>
              {!groupMode && (
                <div id="more-dietary-filters" className="more-dietary-filters" hidden={!moreDietaryFilters}>
                  <div className="quick-diets" role="group" aria-label="More dietary filters">
                    {additionalDietKeys.map(quickDietButton)}
                    {filters.requirements.includes("halal") && halalOptions.map(quickDietButton)}
                  </div>
                </div>
              )}
            </div>
            <div className={`discover-filter-summary ${groupMode ? "discover-group-summary" : ""}`}>
              <section
                className={showDietarySummary ? "active-dietary-filters" : "sr-only"}
                aria-labelledby="active-dietary-heading"
              >
                <div className="active-dietary-header">
                  <h2
                    className={groupMode ? undefined : "sr-only"}
                    id="active-dietary-heading"
                    ref={activeDietaryHeading}
                    tabIndex={-1}
                  >
                    Active dietary filters
                  </h2>
                  {hasClearableRequirements && (
                    <button
                      className="secondary clear-dietary"
                      aria-label={groupMode ? "Clear guest filters" : "Clear all dietary filters"}
                      onClick={() => {
                        activeDietaryHeading.current?.focus({ preventScroll: true });
                        clearDietaryFilters();
                      }}
                    >
                      {groupMode ? "Clear guest filters" : "Clear all"}
                    </button>
                  )}
                </div>
                <p
                  role="status"
                  className="sr-only"
                >
                  {allRequirements.length === 0
                    ? "No dietary filters selected."
                    : `${allRequirements.length} dietary ${allRequirements.length === 1 ? "filter" : "filters"} active.`}
                </p>
                {groupMode ? (
                  <div
                    className="active-dietary-diners"
                    role="region"
                    aria-label="Dietary filters by diner"
                  >
                    {filters.diners.map((diner, index) => {
                      const isProfileDiner = index === 0;
                      const name = diner.label.trim() || `Person ${index + 1}`;
                      const headingId = `active-dietary-diner-${index}`;
                      return (
                        <section
                          className={isProfileDiner
                            ? "active-dietary-diner profile-diner"
                            : "active-dietary-diner"}
                          key={index}
                          aria-labelledby={headingId}
                        >
                          <div className="diner-card-heading">
                            <h3 id={headingId}>{name}</h3>
                            {isProfileDiner ? (
                              <p className="dietary-empty">From your profile</p>
                            ) : diner.requirements.length === 0 && (
                              <p className="dietary-empty">No restrictions</p>
                            )}
                          </div>
                          <button
                            type="button"
                            className="diner-edit-button"
                            aria-label={isProfileDiner
                              ? "View my saved dietary restrictions"
                              : `Edit ${name}’s dietary restrictions`}
                            aria-haspopup="dialog"
                            onClick={(event) => {
                              event.currentTarget.focus({ preventScroll: true });
                              setFilterFocus(index);
                              setPanel("filters");
                            }}
                          >
                            {!isProfileDiner && <Pencil size={13} aria-hidden="true" />}
                            {isProfileDiner ? "View" : "Edit"}
                          </button>
                          {isProfileDiner ? (
                            <ProfileRequirements value={diner.requirements} />
                          ) : diner.requirements.length > 0 && (
                            <div className="active-dietary-list">
                              {dietaryChips(diner.requirements, index, name)}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                ) : allRequirements.length > 0 ? (
                  <div
                    className="active-dietary-list"
                    role="group"
                    aria-label="Remove dietary filters"
                  >
                    {dietaryChips(allRequirements, -1)}
                  </div>
                ) : null}
              </section>
              <div className="filter-chips" role="group" aria-label="Search settings">
                {filters.mode === "group" && (
                  <button
                    className="chip"
                    onClick={() => setFilters({ ...filters, mode: "personal" })}
                  >
                    <UsersRound size={13} />
                    {filters.diners.length} diners
                    <X size={12} />
                  </button>
                )}
                {filters.radius < 20 && (
                  <button
                    className="chip"
                    onClick={() => setFilters({ ...filters, radius: 20 })}
                  >
                    Within {filters.radius} km
                    <X size={12} />
                  </button>
                )}
                {filters.independent && (
                  <button
                    className="chip"
                    onClick={() => setFilters({ ...filters, independent: false })}
                  >
                    Documented evidence only
                    <X size={12} />
                  </button>
                )}
                <MatchingFilterChip
                  strict={filters.strict}
                  onOpen={() => setPanel("filters")}
                />
                <button
                  className="text-button reset-all"
                  onClick={() => setFilters(defaultFilters())}
                >
                  Reset search
                </button>
              </div>
            </div>
          </section>
          <div className="discovery-grid">
            <aside className="map-column" id="discovery-map">
              <RestaurantMap
                results={results}
                origin={filters.origin}
                selected={selected}
                onSelect={selectMarker}
              />
            </aside>
            <section
              className="results-column"
              aria-label="Matching restaurants"
            >
              <div className="results-heading">
                <div className="results-count" aria-live="polite">
                  <h2>{results.length} {results.length === 1 ? "restaurant" : "restaurants"}</h2>
                  {allRequirements.length > 0 && results.length > 0 && (
                    <p>{full} full {full === 1 ? "match" : "matches"}{partial > 0 && ` · ${partial} need more information`}</p>
                  )}
                </div>
                <div className="results-controls">
                  <label className="sort-label">
                    <span>Sort by</span>
                    <select
                      aria-label="Sort restaurants"
                      value={filters.sort}
                      onChange={(e) =>
                        setFilters({ ...filters, sort: e.target.value as Filters["sort"] })
                      }
                    >
                      <option value="nearest">Nearest first</option>
                      <option value="price">Lowest estimated price</option>
                      <option value="match">Best dietary match</option>
                    </select>
                  </label>
                  <div className="results-view" role="group" aria-label="Results layout">
                    <button type="button" aria-pressed={resultsView === "carousel"} onClick={() => setResultsView("carousel")}>
                      <MoveHorizontal size={14} aria-hidden="true" /> Carousel
                    </button>
                    <button type="button" aria-pressed={resultsView === "grid"} onClick={() => setResultsView("grid")}>
                      <LayoutGrid size={14} aria-hidden="true" /> Grid
                    </button>
                  </div>
                </div>
              </div>
              {activeAllergyCount > 0 && (
                <div className="discovery-allergy-note">
                  <ShieldAlert size={16} aria-hidden="true" />
                  <p><strong>Allergy cross-contact</strong> · Confirm ingredients and preparation directly with the restaurant.</p>
                </div>
              )}
              {allRequirements.includes("sugarConscious") && (
                <div className="discovery-allergy-note">
                  <strong>Sugar-conscious preference</strong>
                  <p>{sugarCaveat}</p>
                </div>
              )}
              {results.length ? (
                <RestaurantResults
                  view={resultsView}
                  resultIds={results.map(({ restaurant }) => restaurant.id)}
                  scrollPosition={resultsScroll}
                >
                  {results.map((result) => (
                    <RestaurantCard
                      key={result.restaurant.id}
                      result={result}
                      saved={shortlist.includes(result.restaurant.id)}
                      selected={selected === result.restaurant.id}
                      onSave={() => toggleSave(result.restaurant.id)}
                      onOpen={(event) =>
                        openDetails(result.restaurant.id, event.currentTarget.id)
                      }
                    />
                  ))}
                </RestaurantResults>
              ) : (
                <div className="empty-state">
                  <span>
                    <Search size={28} />
                  </span>
                  <h3>No restaurants match this search</h3>
                  <p>
                    Try a wider distance or Flexible matching to explore
                    unconfirmed options. Your saved profile will stay the same.
                  </p>
                  <button
                    className="primary"
                    onClick={() => setPanel("filters")}
                  >
                    Adjust filters
                    <SlidersHorizontal size={16} />
                  </button>
                  <button
                    className="text-button"
                    onClick={() => setFilters(defaultFilters())}
                  >
                    Reset search
                  </button>
                </div>
              )}
              <p className="results-footnote">
                Prices and restaurant locations are fictional demo data.
                Menu-only estimates exclude tax, tips and extras.
              </p>
            </section>
          </div>
        </main>
      )}

      <footer className="site-footer">
        <span>
          <strong>Plateful</strong> · Find food that fits you.
        </span>
        <span>MSE 343 · Group 19 — Mouseketeers · Academic prototype</span>
      </footer>
      {panel === "allergies" && (
        <AllergyDrawer
          applied={filters.requirements}
          onClose={() => setPanel(null)}
          onApply={(allergies) => {
            setFilters((current) => ({
              ...current,
              requirements: [
                ...current.requirements.filter((key) => !isAllergyRequirement(key)),
                ...allergies,
              ],
            }));
            setPanel(null);
            setToast("Allergy filters updated.");
          }}
        />
      )}
      {panel === "filters" && (
        <FilterDrawer
          applied={filters}
          profile={profile}
          focusTarget={filterFocus}
          onClose={() => {
            setPanel(null);
            setFilterFocus(null);
          }}
          onApply={(f) => {
            setFilters(f);
            setFilterFocus(null);
            setPanel(null);
            rememberSearch(f.query);
            setToast("Search updated. Your saved profile has not changed.");
          }}
          onSave={(f) => saveProfile(profileFromFilters(f))}
        />
      )}
      {panel === "profile" && (
        <ProfilePanel
          profile={profile}
          onClose={() => setPanel(null)}
          onSave={saveProfile}
          onFind={(p, saved) => {
            setFilters((f) =>
              f.mode === "group" && saved
                ? { ...f, diners: withProfileDiner(f.diners, p) }
                : applyProfile(f, p),
            );
            setPanel(null);
            showListing("discover");
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
function ProfilePanel({
  profile,
  onClose,
  onSave,
  onFind,
}: {
  profile: Profile;
  onClose: () => void;
  onSave: (p: Profile) => void;
  onFind: (p: Profile, saved: boolean) => void;
}) {
  const [draft, setDraft] = useState<Filters>(() =>
    applyProfile(defaultFilters(), profile),
  );
  const [save, setSave] = useState(true);
  return (
    <Modal
      title="Your dietary profile"
      subtitle="We’ll use your preferences to help you discover suitable restaurants. You can change them anytime."
      onClose={onClose}
      footer={
        <button
          className="primary full-width"
          onClick={() => {
            const p = profileFromFilters(draft);
            if (save) onSave(p);
            onFind(p, save);
          }}
        >
          Save profile with my changes
          <ArrowRight size={17} />
        </button>
      }
    >
      <div className="profile-intro">
        <span>
          <UserRound size={25} />
        </span>
        <div>
          <strong>A starting point, just for you.</strong>
          <p>
            Your profile stores personal preferences. Each search can have its
            own temporary filters.
          </p>
        </div>
      </div>
      <DietPicker
        value={draft.requirements}
        onChange={(requirements) => setDraft({ ...draft, requirements })}
      />
      <div className="filter-section">
        <EvidenceControls value={draft} onChange={setDraft} />
      </div>
      <label className="check-row save-check">
        <input
          type="checkbox"
          checked={save}
          onChange={(e) => setSave(e.target.checked)}
        />
        <span>
          <strong>Save my dietary preferences</strong>
        </span>
      </label>
    </Modal>
  );
}
