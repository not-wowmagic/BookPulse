import { lazy, Suspense, useState } from "react";
import Hero from "./components/Hero";
import Navbar from "./components/Navbar";
import ErrorBoundary from "./components/ErrorBoundary";
import { useBookData } from "./hooks/useBookData";

/* Lazy-load below-fold sections for faster initial paint */
const BookOfTheWeek = lazy(() => import("./components/BookOfTheWeek"));
const ConvergenceDetector = lazy(() => import("./components/ConvergenceDetector"));
const TrendingBoard = lazy(() => import("./components/TrendingBoard"));
const Features = lazy(() => import("./components/Features"));
const DataProtocol = lazy(() => import("./components/DataProtocol"));
const EmailDigest = lazy(() => import("./components/EmailDigest"));
const Footer = lazy(() => import("./components/Footer"));
const BookDetail = lazy(() => import("./components/BookDetail"));
const SourceHealth = lazy(() => import("./components/SourceHealth"));
const Methodology = lazy(() => import("./components/Methodology"));
const BreakoutRadar = lazy(() => import("./components/BreakoutRadar"));

/* Shape-matching skeletons reserve layout space (no spinner-only CLS).
   Previous snapshot stays visible while polling; these only cover the
   initial lazy-chunk load. */
function SectionSkeleton({ label = "Loading section", lines = 3 }) {
  return (
    <div
      className="container-bp"
      style={{ paddingTop: "4rem", paddingBottom: "4rem" }}
      role="status"
      aria-label={label}
    >
      <div className="skeleton-block" style={{ width: "38%", height: "1.5rem", marginBottom: "1rem" }} />
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="skeleton-block"
          style={{ width: "100%", height: "4.5rem", marginBottom: "1rem" }}
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export default function App() {
  const [selectedBook, setSelectedBook] = useState(null);
  const {
    booktokph, phbookclub, goodreads, fullFeed,
    lastUpdated, status, mode, error,
    activeVibeFilter, setActiveVibeFilter, filterCounts, unfilteredCounts, refreshData,
  } = useBookData();

  return (
    <>
      {/* Global Noise Overlay */}
      <div className="noise-overlay" aria-hidden="true" />

      {/* Skip-to-content link for keyboard users */}
      <a
        href="#trending-board"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[10000] focus:bg-signal focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:font-heading focus:text-sm focus:font-bold"
      >
        Skip to trending books
      </a>

      {/* Navbar (always visible) */}
      <Navbar status={status} />

      <main>
        {/* Hero loads eagerly — value, freshness, and data path above the fold */}
        <Hero lastUpdated={lastUpdated} />

        {/* Trending Board first: data must be reachable without hunting.
            Book of the Week / Convergence follow as summaries of the same
            snapshot (progressive disclosure: row → detail drawer). */}
        <ErrorBoundary
          title="Trend data unavailable"
          message="BookPulse couldn't load the latest published snapshot. The data pipeline may need a moment. Try refreshing."
        >
          <Suspense fallback={<SectionSkeleton label="Loading trending books" lines={4} />}>
            <TrendingBoard
              booktokph={booktokph}
              phbookclub={phbookclub}
              goodreads={goodreads}
              status={status}
              mode={mode}
              error={error}
              activeVibeFilter={activeVibeFilter}
              setActiveVibeFilter={setActiveVibeFilter}
              filterCounts={filterCounts}
              unfilteredCounts={unfilteredCounts}
              onSelectBook={setSelectedBook}
              onRetry={refreshData}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary>
          <Suspense fallback={<SectionSkeleton label="Loading book of the week" lines={1} />}>
            <BookOfTheWeek fullFeed={fullFeed} onSelectBook={setSelectedBook} />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary>
          <Suspense fallback={<SectionSkeleton label="Loading cross-platform highlights" lines={2} />}>
            <ConvergenceDetector fullFeed={fullFeed} onSelectBook={setSelectedBook} />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary><Suspense fallback={<SectionSkeleton label="Loading source health" lines={2} />}><SourceHealth /></Suspense></ErrorBoundary>

        <ErrorBoundary><Suspense fallback={<SectionSkeleton label="Loading breakout radar" lines={2} />}><BreakoutRadar onSelectBook={setSelectedBook} /></Suspense></ErrorBoundary>

        <ErrorBoundary><Suspense fallback={<SectionSkeleton label="Loading methodology" lines={3} />}><Methodology /></Suspense></ErrorBoundary>

        <ErrorBoundary>
          <Suspense fallback={<SectionSkeleton label="Loading trend highlights" lines={1} />}>
            <Features booktokph={booktokph} phbookclub={phbookclub} goodreads={goodreads} filteredBy={activeVibeFilter} totalBooks={filterCounts?.all} />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary>
          <Suspense fallback={<SectionSkeleton label="Loading how BookPulse works" lines={2} />}>
            <DataProtocol />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary>
          <Suspense fallback={<SectionSkeleton label="Loading digest signup" lines={1} />}>
            <EmailDigest />
          </Suspense>
        </ErrorBoundary>
      </main>

      <Suspense fallback={null}>
        <Footer />
      </Suspense>
      {selectedBook && <Suspense fallback={null}><BookDetail key={selectedBook.canonicalKey || selectedBook.id} book={selectedBook} onClose={() => setSelectedBook(null)} /></Suspense>}
    </>
  );
}
