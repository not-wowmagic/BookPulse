import { useLayoutEffect, useRef } from "react";

/**
 * Reveal: IntersectionObserver entrance that replaces GSAP ScrollTrigger.
 *
 * Markup renders fully visible. After mount (before paint) JS arms the
 * element with .reveal-armed only when motion is allowed and
 * IntersectionObserver exists; on first intersection it reveals once,
 * disconnects, then drops the reveal classes after the transition so
 * hover transitions on the element are never delayed by the entry delay.
 * With no JS, reduced motion, or no IntersectionObserver the content
 * simply stays visible. Stagger is transition-delay in 0.08s steps
 * passed in via the `delay` prop (milliseconds).
 */
export default function Reveal({
  as: Tag = "div",
  className = "",
  delay = 0,
  y = 24,
  scale = 1,
  duration = 600,
  rootMargin = "0px 0px -15% 0px",
  children,
  style,
  ...rest
}) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    if (typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    el.classList.add("reveal", "reveal-armed");
    el.style.setProperty("--reveal-y", `${y}px`);
    el.style.setProperty("--reveal-scale", String(scale));
    el.style.setProperty("--reveal-delay", `${delay}ms`);
    el.style.setProperty("--reveal-duration", `${duration}ms`);
    let timer;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        io.disconnect();
        el.classList.remove("reveal-armed");
        el.classList.add("reveal-revealed");
        timer = setTimeout(() => {
          el.classList.remove("reveal", "reveal-revealed");
          el.style.removeProperty("--reveal-y");
          el.style.removeProperty("--reveal-scale");
          el.style.removeProperty("--reveal-delay");
          el.style.removeProperty("--reveal-duration");
        }, delay + duration + 120);
      }
    }, { rootMargin, threshold: 0 });
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [rootMargin, delay, duration, scale, y]);

  const Component = Tag;
  return <Component ref={ref} className={className || undefined} style={style} {...rest}>{children}</Component>;
}
