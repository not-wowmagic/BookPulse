import { useState, useRef, useCallback } from "react";

/**
 * BookCover — displays a book cover image with styled fallback.
 * Uses the coverUrl from the API payload. Detects Open Library's 1x1
 * transparent pixel "no cover" response via onLoad check.
 * Fallback resets whenever the cover prop changes (C-07 witness).
 */
export default function BookCover({ cover, title, author, size = 48 }) {
  const [showFallback, setShowFallback] = useState(!cover);
  const [prevCover, setPrevCover] = useState(cover);

  // Reset fallback when the cover prop changes (render-phase adjustment).
  if (cover !== prevCover) {
    setPrevCover(cover);
    setShowFallback(!cover);
  }
  const imgRef = useRef(null);

  const w = size;
  const h = Math.round(size * 1.5);

  const handleLoad = useCallback(() => {
    // Open Library returns a 1x1 transparent GIF when it doesn't have a cover.
    // Detect this and switch to fallback.
    const img = imgRef.current;
    if (img && (img.naturalWidth <= 10 || img.naturalHeight <= 10)) {
      setShowFallback(true);
    }
  }, []);

  const handleError = useCallback(() => {
    setShowFallback(true);
  }, []);

  const stamp = cover ? "COVER NOT FOUND" : "NO COVER ON RECORD";
  const isSignalTheme = ((title || "").length % 2) === 0;

  // Fallback placeholder
  const Placeholder = (
    <div
      className={`neo-brutalist-poster ${isSignalTheme ? "neo-brutalist-poster--signal" : "neo-brutalist-poster--void"} flex-shrink-0 flex items-center justify-center p-2 text-center transition-opacity`}
      style={{
        width: w,
        height: h,
        minWidth: w,
      }}
    >
      <div className="neo-brutalist-noise" aria-hidden="true" />
      <div className="neo-brutalist-stamp" aria-hidden="true">{stamp}</div>
      <span
        className="neo-brutalist-title leading-[1.02] text-balance"
        style={{ fontSize: Math.max(10, size * 0.2) }}
      >
        {title}
      </span>
    </div>
  );

  if (showFallback) return Placeholder;

  return (
    <div
      className="flex-shrink-0 overflow-hidden rounded-lg shadow-md relative"
      style={{ width: w, height: h, minWidth: w }}
    >
      <img
        ref={imgRef}
        src={cover}
        alt={`${title} by ${author}`}
        className="w-full h-full object-cover"
        loading="lazy"
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={handleError}
      />
    </div>
  );
}
