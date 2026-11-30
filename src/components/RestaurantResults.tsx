import { useCallback, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type ResultsView = "carousel" | "grid";
export type ResultsScroll = { key: string; left: number };

function carouselMetrics(track: HTMLDivElement, count: number) {
  const style = getComputedStyle(track);
  const perPage = Number(style.getPropertyValue("--results-per-row")) || 1;
  const step = track.clientWidth + (parseFloat(style.columnGap) || 0);
  const limit = track.scrollWidth - track.clientWidth;
  const total = Math.ceil(count / perPage);
  const index = limit > 0 && track.scrollLeft >= limit - 1
    ? total - 1
    : Math.min(total - 1, Math.round(track.scrollLeft / step));
  return { index, total, step, limit };
}

export default function RestaurantResults({
  view,
  resultIds,
  scrollPosition,
  children,
}: {
  view: ResultsView;
  resultIds: string[];
  scrollPosition: RefObject<ResultsScroll>;
  children: ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [pagination, setPagination] = useState({ index: 0, total: 1 });
  const resultKey = resultIds.join(",");
  const count = resultIds.length;
  const carousel = view === "carousel";
  const updatePagination = useCallback((track: HTMLDivElement) => {
    const { index, total } = carouselMetrics(track, count);
    setPagination((current) => current.index === index && current.total === total
      ? current
      : { index, total });
  }, [count]);

  useLayoutEffect(() => {
    if (scrollPosition.current.key !== resultKey) {
      scrollPosition.current = { key: resultKey, left: 0 };
    }
    const track = trackRef.current;
    if (!track || !carousel) return;
    track.scrollTo({ left: scrollPosition.current.left, behavior: "instant" });
    const observer = new ResizeObserver(() => updatePagination(track));
    updatePagination(track);
    observer.observe(track);
    return () => observer.disconnect();
  }, [carousel, resultKey, scrollPosition, updatePagination]);

  const showPage = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const { step, limit } = carouselMetrics(track, count);
    track.scrollTo({ left: Math.min(index * step, limit) });
  };

  return (
    <div className={`results-gallery ${carousel ? "results-gallery-carousel" : ""}`}>
      <div
        ref={trackRef}
        className={`results-track ${carousel ? "results-track-carousel" : "results-track-grid"}`}
        role={carousel ? "group" : undefined}
        aria-label={carousel ? "Restaurant carousel" : undefined}
        tabIndex={carousel ? 0 : undefined}
        onScroll={carousel ? (event) => {
          const track = event.currentTarget;
          scrollPosition.current.left = track.scrollLeft;
          updatePagination(track);
        } : undefined}
      >
        {children}
      </div>
      {carousel && pagination.total > 1 && (
        <>
          <button type="button" className="carousel-arrow carousel-previous" aria-label="Previous restaurants" disabled={pagination.index === 0} onClick={() => showPage(pagination.index - 1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" className="carousel-arrow carousel-next" aria-label="Next restaurants" disabled={pagination.index >= pagination.total - 1} onClick={() => showPage(pagination.index + 1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <div className="carousel-pagination" role="group" aria-label="Restaurant pages">
            {Array.from({ length: pagination.total }, (_, index) => (
              <button
                type="button"
                key={index}
                aria-label={`Restaurant page ${index + 1} of ${pagination.total}`}
                aria-current={pagination.index === index ? "true" : undefined}
                onClick={() => showPage(index)}
              />
            ))}
          </div>
          <p className="carousel-page-count" aria-live="polite">
            Page {pagination.index + 1} of {pagination.total}
          </p>
        </>
      )}
    </div>
  );
}
