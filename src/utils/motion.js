/**
 * Shared motion helpers — GSAP must enhance visible-by-default content,
 * never gate it. Every reveal checks reduced-motion first and uses
 * `gsap.set` + `to` (opacity starts at 1 in markup) so content stays
 * readable with JS off, GSAP blocked/slow, or reduced-motion on.
 */
export function prefersReducedMotion() {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Fade/slide targets in from a small offset. Targets are visible by
 * default; this only animates transform/opacity from hidden to shown
 * when motion is allowed. Returns a cleanup that reverts the context.
 */
export function revealIn(gsap, targets, trigger, { y = 24, duration = 0.6, stagger = 0.08 } = {}) {
  if (prefersReducedMotion() || !targets?.length) return () => {};
  const list = Array.from(targets).filter(Boolean);
  if (!list.length) return () => {};
  gsap.set(list, { opacity: 0, y });
  const tween = gsap.to(list, {
    opacity: 1,
    y: 0,
    duration,
    ease: "power3.out",
    stagger,
    scrollTrigger: trigger
      ? { trigger, start: "top 88%", toggleActions: "play none none none" }
      : undefined,
  });
  return () => {
    tween.scrollTrigger?.kill();
    tween.kill();
    gsap.set(list, { clearProps: "opacity,transform" });
  };
}
