import { useEffect, useState } from "react";
import { Radio, ChevronDown } from "lucide-react";
import Reveal from "./Reveal";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <Reveal
      as="nav"
      y={-80}
      duration={800}
      delay={300}
      rootMargin="0px"
      id="navbar-main"
      style={{ top: scrolled ? "0.75rem" : "1.25rem" }}
      className="fixed left-1/2 -translate-x-1/2 z-50 transition-all duration-500 w-auto max-w-[calc(100vw-2rem)]"
    >
      <div
        className={`flex items-center gap-4 md:gap-6 px-5 md:px-8 py-3 md:py-3.5 border-2 border-black transition-all duration-500 ${
          scrolled
            ? "bg-black/95 backdrop-blur-xl shadow-brutal-hover"
            : "bg-offwhite/95 backdrop-blur-xl shadow-brutal"
        } rounded-container`}
      >
        {/* Logo */}
        <a
          href="#"
          id="navbar-logo"
          className="flex items-center gap-1 no-underline min-h-11"
        >
          <span
            className={`text-xl font-bold tracking-tight font-heading ${
              scrolled ? "text-white" : "text-black"
            }`}
          >
            Book
          </span>
          <span
            className="text-xl font-bold tracking-tight font-heading text-signal"
          >
            Pulse
          </span>
        </a>

        {/* Divider */}
        <div
          className={`w-px h-5 ${scrolled ? "bg-white/20" : "bg-black/15"}`}
        />

        {/* Live Sync */}
        <div className="flex items-center gap-2" id="navbar-sync">
          <div className="pulse-dot">
            <div className="w-2 h-2 rounded-full bg-up" />
          </div>
          <span
            className={`text-xs font-data tracking-wide hidden sm:inline ${
              scrolled ? "text-white/70" : "text-midgray"
            }`}
          >
            LIVE SYNC
          </span>
        </div>

        {/* Divider */}
        <div
          className={`w-px h-5 hidden md:block ${scrolled ? "bg-white/20" : "bg-black/15"}`}
        />

        {/* Country Toggle */}
        <button
          id="navbar-country"
          className={`flex items-center gap-1.5 text-xs font-data tracking-wide cursor-pointer bg-transparent border-none hidden md:flex min-h-11 px-2 ${
            scrolled ? "text-white/70" : "text-midgray"
          }`}
        >
          <Radio size={13} aria-hidden="true" />
          <span>PH</span>
          <ChevronDown size={12} aria-hidden="true" />
        </button>
      </div>
    </Reveal>
  );
}
