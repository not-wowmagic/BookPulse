import { useRef, useEffect } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../utils/motion";

const FILTER_OPTIONS = [
  { key: "all", label: "All books" },
  { key: "convergent", label: "Multi-source" },
];

/**
 * SnapshotFilterBar — Snapshot filter pills with live counts.
 * Only filters the contract actually supports (all vs multi-source).
 * Counts come from the current snapshot; missing counts hide the pill.
 */
export default function SnapshotFilterBar({ activeFilter, setActiveFilter, counts }) {
  const barRef = useRef(null);

  useEffect(() => {
    const el = barRef.current;
    if (prefersReducedMotion() || !el) return undefined;
    gsap.set(el, { opacity: 0, y: 12 });
    const tween = gsap.to(el, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" });
    return () => {
      tween.kill();
      gsap.set(el, { clearProps: "opacity,transform" });
    };
  }, []);

  return (
    <div
      ref={barRef}
      className="snapshot-filter-bar"
      role="toolbar"
      aria-label="Filter trend books"
    >
      <div className="snapshot-filter-scroll">
        {FILTER_OPTIONS.map((opt) => {
          const isActive = activeFilter === opt.key;
          const count = counts?.[opt.key];
          return (
            <button
              key={opt.key}
              onClick={() => setActiveFilter(isActive ? "all" : opt.key)}
              className={`snapshot-pill ${isActive ? "snapshot-pill--active" : ""}`}
              aria-pressed={isActive}
              aria-label={`Filter by ${opt.label}${count != null ? `, ${count} books` : ""}`}
              style={{ minHeight: "44px" }}
            >
              {opt.label}
              {count != null && (
                <span className="ml-1 tabular-nums" aria-hidden="true">({count})</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
