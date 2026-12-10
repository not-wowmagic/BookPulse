import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../utils/motion";

const SYNC_LABELS = {
  loading: "Loading snapshot",
  warming: "Warming up",
  ok: "Snapshot current",
  stale: "Snapshot stale",
  error: "Snapshot unavailable",
};

const NAV_LINKS = [
  { href: "#trending-board", label: "Trending" },
  { href: "#source-health", label: "Sources" },
  { href: "#methodology", label: "Methodology" },
];

function NavbarContent({ scrolled, status }) {
  return (
    <div
      className={`flex items-center gap-4 md:gap-6 px-5 md:px-8 py-3 md:py-3.5 border-2 border-black transition-colors duration-500 ${
        scrolled
          ? "bg-black/95 backdrop-blur-xl shadow-[4px_4px_0px_#E63B2E]"
          : "bg-offwhite/95 backdrop-blur-xl shadow-[4px_4px_0px_#111111]"
      }`}
      style={{ borderRadius: "2rem" }}
    >
      <a
        href="#hero-section"
        id="navbar-logo"
        className="flex items-center no-underline min-h-[44px]"
        aria-label="BookPulse — back to top"
      >
        <span
          className={`text-lg md:text-xl font-bold tracking-tight font-heading ${
            scrolled ? "text-white" : "text-black"
          }`}
        >
          Book<span className="text-signal">Pulse</span>
        </span>
      </a>

      <div className={`w-px h-5 ${scrolled ? "bg-white/20" : "bg-black/15"}`} />

      {/* Snapshot status — driven by real API status, never always-green */}
      <div className="flex items-center gap-2" id="navbar-sync" role="status" aria-label={`Snapshot status: ${SYNC_LABELS[status] || status || "unknown"}`}>
        <div className={status === "ok" ? "pulse-dot" : undefined}>
          <div
            className={`w-2 h-2 rounded-full ${
              status === "ok"
                ? "bg-green-500"
                : status === "stale"
                  ? "bg-amber-500"
                  : status === "error"
                    ? "bg-signal"
                    : "bg-midgray"
            }`}
          />
        </div>
        <span
          className={`text-xs font-data tracking-wide hidden sm:inline ${
            scrolled ? "text-white/80" : "text-midgray"
          }`}
        >
          {SYNC_LABELS[status] || "Snapshot unknown"}
        </span>
      </div>

      <div className={`w-px h-5 hidden md:block ${scrolled ? "bg-white/20" : "bg-black/15"}`} />

      {/* Section links — labels match destinations exactly */}
      <nav aria-label="Sections" className="hidden md:flex items-center gap-5">
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className={`inline-flex items-center text-xs font-data tracking-wide no-underline min-h-[44px] px-1 ${
              scrolled ? "text-white/80 hover:text-white" : "text-midgray hover:text-black"
            }`}
          >
            {link.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

export default function Navbar({ status }) {
  const navRef = useRef(null);
  const innerRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    // Centering stays a CSS transform on <nav>; GSAP animates only the inner
    // box's `y`, so the two never fight over `transform`.
    const el = innerRef.current;
    if (prefersReducedMotion() || !el) return undefined;
    const tween = gsap.fromTo(el, { y: -24 }, { y: 0, duration: 0.6, ease: "power3.out", delay: 0.15, clearProps: "transform" });
    return () => {
      tween.kill();
      gsap.set(el, { clearProps: "transform" });
    };
  }, []);

  return (
    <nav
      ref={navRef}
      id="navbar-main"
      className={`fixed left-1/2 -translate-x-1/2 z-50 transition-[top] duration-500 w-auto max-w-[calc(100vw-2rem)] ${
        scrolled ? "top-3" : "top-5"
      }`}
    >
      <div ref={innerRef}>
        <NavbarContent scrolled={scrolled} status={status} />
      </div>
    </nav>
  );
}
