import Reveal from "./Reveal";

const FILTER_OPTIONS = [
  { key: "all", label: "All books" },
  { key: "convergent", label: "Multi-source" },
];

/**
 * VibeFilterBar — Horizontally scrollable pill bar for vibe-based filtering.
 * Placed at the top of TrendingBoard.
 */
export default function VibeFilterBar({ activeFilter, setActiveFilter }) {
  return (
    <Reveal
      y={12}
      duration={600}
      rootMargin="0px"
      className="relative mb-2"
      role="toolbar"
      aria-label="Filter trend books"
    >
      <div className="vibe-filter-scroll">
        {FILTER_OPTIONS.map((opt) => {
          const isActive = activeFilter === opt.key;
          return (
            <button
              key={opt.key}
              onClick={() => setActiveFilter(isActive ? "all" : opt.key)}
              className={`vibe-pill ${isActive ? "vibe-pill--active" : ""}`}
              aria-pressed={isActive}
              aria-label={`Filter by ${opt.label}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </Reveal>
  );
}
