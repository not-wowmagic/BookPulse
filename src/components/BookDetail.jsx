import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { fetchBookHistory } from "../services/historyApi";

const pht = (value) => value ? new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(new Date(value)) : "Not available";

const SERIES_COLORS = ["#E63B2E", "#1d6fb8", "#178142", "#7a4fd0", "#b57a00"];

function SeriesChart({ series }) {
  const points = series.flatMap((item) => item.points.map((point) => ({ ...point, label: `${item.source} · ${item.signalType}` })));
  if (points.length < 2) return <p className="detail-note">Not enough persisted points to draw a trend line.</p>;
  const times = points.map((p) => new Date(p.capturedAtUtc).getTime()).filter((t) => Number.isFinite(t));
  if (!times.length) return <p className="detail-note">Persisted points lack usable timestamps.</p>;
  const minT = Math.min(...times), maxT = Math.max(...times);
  const coordinates = (item) => {
    const values = item.points.map((point) => Number(point.value)).filter((v) => Number.isFinite(v));
    const minV = values.length ? Math.min(...values) : 0;
    const maxV = values.length ? Math.max(...values) : 0;
    return (point) => {
      const x = maxT === minT ? 150 : 10 + ((new Date(point.capturedAtUtc) - minT) / (maxT - minT)) * 280;
      const y = maxV === minV ? 60 : 110 - ((Number(point.value) - minV) / (maxV - minV)) * 100;
      return `${x},${y}`;
    };
  };
  return (
    <>
      <ul className="detail-legend" aria-label="Chart series legend">
        {series.map((item, index) => (
          <li key={`${item.source}-${item.signalType}`}>
            <span className="detail-legend-swatch" style={{ background: SERIES_COLORS[index % SERIES_COLORS.length] }} aria-hidden="true" />
            {item.source} · {item.signalType} ({item.unit})
          </li>
        ))}
      </ul>
      <svg className="history-chart" viewBox="0 0 300 120" role="img" aria-label={`Trend chart containing ${points.length} persisted observations across ${series.length} series`}>
        {series.map((item, index) => (
          <polyline
            key={`${item.source}-${item.signalType}`}
            points={[...item.points].sort((a, b) => new Date(a.capturedAtUtc) - new Date(b.capturedAtUtc)).map(coordinates(item)).join(" ")}
            fill="none"
            stroke={SERIES_COLORS[index % SERIES_COLORS.length]}
            strokeWidth="2.5"
          />
        ))}
      </svg>
      <p className="detail-note">Each signal line is scaled independently; unlike units are not compared.</p>
    </>
  );
}

export default function BookDetail({ book, onClose }) {
  const [state, setState] = useState({ status: "loading", data: null, error: null });
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const restoreFocusRef = useRef(null);

  // Focus trap + scroll lock + Escape + focus return (INV-15)
  useEffect(() => {
    restoreFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") { onClose(); return; }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (restoreFocusRef.current instanceof HTMLElement) restoreFocusRef.current.focus();
    };
  }, [onClose]);

  useEffect(() => {
    const controller = new AbortController();
    fetchBookHistory(book.canonicalKey || book.id, { signal: controller.signal })
      .then((data) => setState({ status: "ready", data, error: null }))
      .catch((error) => {
        if (error.name !== "AbortError") setState({ status: "error", data: null, error: error.message });
      });
    return () => controller.abort();
  }, [book]);

  const h = state.data;
  const current = h?.current ?? {};
  return (
    <div className="detail-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside ref={panelRef} className="book-detail" role="dialog" aria-modal="true" aria-labelledby="book-detail-title">
        <button ref={closeRef} className="detail-close" onClick={onClose} aria-label="Close book history" style={{ minWidth: "44px", minHeight: "44px" }}>
          <X />
        </button>
        <p className="detail-kicker">Persisted trend history</p>
        <h2 id="book-detail-title">{book.title}</h2>
        <p className="detail-author">{book.author}</p>
        {state.status === "loading" && <p role="status" className="detail-state">Loading historical observations…</p>}
        {state.status === "error" && <p role="alert" className="detail-state">{state.error}</p>}
        {h && (
          <>
            <div className="detail-metrics">
              <div><small>Current score</small><strong>{current.score ?? "—"}</strong></div>
              <div><small>Snapshot score movement</small><strong>{current.scoreChange == null ? "—" : `${current.scoreChange > 0 ? "+" : ""}${current.scoreChange}`}</strong></div>
              <div><small>Current rank</small><strong>{current.rank ?? "—"}</strong></div>
              <div><small>Snapshot rank movement</small><strong>{current.rankChange == null ? "—" : `${current.rankChange > 0 ? "+" : ""}${current.rankChange}`}</strong></div>
              <div><small>Peak score</small><strong>{h.peakScore ?? "—"}</strong></div>
              <div><small>Peak rank</small><strong>{h.peakRank ?? "—"}</strong></div>
            </div>
            {!h.sufficientHistory && (
              <p className="detail-warning">Insufficient history — metrics will become more meaningful after additional successful snapshots.</p>
            )}
            <SeriesChart series={h.series || []} />
            <p className="detail-note">First observed: {pht(h.firstSeenAtUtc)} PHT</p>
            <h3>Source breakdown</h3>
            {(h.series || []).length ? (
              <ul className="detail-sources">
                {h.series.map((s) => (
                  <li key={`${s.source}-${s.signalType}`}>
                    <strong>{s.source}</strong>
                    <span>{s.signalType} · {s.unit} · {s.points.length} point{s.points.length === 1 ? "" : "s"}</span>
                    <small>Fresh as of {pht(s.points.at(-1)?.capturedAtUtc)} PHT</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="detail-state">No persisted observations are available.</p>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
