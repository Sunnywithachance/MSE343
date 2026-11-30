import { useLayoutEffect, useRef, useState } from "react";

type Listing = "discover" | "saved";
type Screen =
  | { page: Listing }
  | { page: "details"; id: string; from: Listing };
type Entry = { screen: Screen; index: number };
type Position = { scrollTop: number; focusId?: string };

export function useRestaurantNavigation() {
  const [entry, setEntry] = useState<Entry>(
    () => window.history.state?.platefulEntry ?? { screen: { page: "discover" }, index: 0 },
  );
  const current = useRef(entry);
  const rendered = useRef(entry);
  const positions = useRef(new Map<number, Position>());

  useLayoutEffect(() => {
    const history = window.history;
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    history.replaceState({ ...history.state, platefulEntry: current.current }, "");

    function restoreEntry(event: PopStateEvent) {
      const next: Entry | undefined = event.state?.platefulEntry;
      if (!next) return;
      const index = current.current.index;
      positions.current.set(index, {
        ...positions.current.get(index),
        scrollTop: window.scrollY,
      });
      current.current = next;
      setEntry(next);
    }

    window.addEventListener("popstate", restoreEntry);
    return () => {
      window.removeEventListener("popstate", restoreEntry);
      history.scrollRestoration = previousRestoration;
    };
  }, []);

  useLayoutEffect(() => {
    if (rendered.current === entry) return;
    rendered.current = entry;
    const position = positions.current.get(entry.index);
    const opener = position?.focusId && document.getElementById(position.focusId);
    const focusTarget = opener || document.querySelector("main");
    focusTarget?.focus({ preventScroll: true });
    window.scrollTo(0, position?.scrollTop ?? 0);
  }, [entry]);

  function navigate(screen: Screen, focusId?: string) {
    const index = current.current.index;
    positions.current.set(index, { scrollTop: window.scrollY, focusId });
    const next = { screen, index: index + 1 };
    // A new navigation replaces any forward entries in browser history.
    for (const savedIndex of positions.current.keys()) {
      if (savedIndex > index) positions.current.delete(savedIndex);
    }
    window.history.pushState({ ...window.history.state, platefulEntry: next }, "");
    current.current = next;
    setEntry(next);
  }

  function showListing(page: Listing) {
    if (entry.screen.page === page) return;
    if (entry.screen.page === "details" && entry.screen.from === page) {
      window.history.back();
      return;
    }
    navigate({ page });
  }

  function goHome() {
    if (entry.screen.page === "discover") window.scrollTo(0, 0);
    else navigate({ page: "discover" });
  }

  function openDetails(id: string, focusId: string) {
    if (entry.screen.page === "details") return;
    navigate({ page: "details", id, from: entry.screen.page }, focusId);
  }

  return { screen: entry.screen, showListing, goHome, openDetails };
}
