// Reveal entrance: IntersectionObserver + CSS (ported from legacy Reveal.jsx, 045).
// Markup renders fully visible. Arming adds classes only when motion is allowed
// and IntersectionObserver exists; on first intersection the element reveals
// once, disconnects, then drops the reveal classes so hover transitions are
// never delayed by the entry stagger. No JS/IO/reduced-motion = stays visible.

export type RevealOptions = {
  delay?: number;
  y?: number;
  scale?: number;
  duration?: number;
  rootMargin?: string;
};

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
  const { delay = 0, y = 24, scale = 1, duration = 600, rootMargin = "0px 0px -15% 0px" } = options;

  if (typeof window === "undefined") return;
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  if (!("IntersectionObserver" in window)) return;

  let timer: ReturnType<typeof setTimeout> | undefined;
  node.classList.add("reveal", "reveal-armed");
  node.style.setProperty("--reveal-y", `${y}px`);
  node.style.setProperty("--reveal-scale", String(scale));
  node.style.setProperty("--reveal-delay", `${delay}ms`);
  node.style.setProperty("--reveal-duration", `${duration}ms`);

  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        io.disconnect();
        node.classList.remove("reveal-armed");
        node.classList.add("reveal-revealed");
        timer = setTimeout(() => {
          node.classList.remove("reveal", "reveal-revealed");
          node.style.removeProperty("--reveal-y");
          node.style.removeProperty("--reveal-scale");
          node.style.removeProperty("--reveal-delay");
          node.style.removeProperty("--reveal-duration");
        }, delay + duration + 120);
      }
    },
    { rootMargin, threshold: 0 },
  );
  io.observe(node);

  return {
    destroy() {
      io.disconnect();
      if (timer) clearTimeout(timer);
    },
  };
}
