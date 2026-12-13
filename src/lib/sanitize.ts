// Frontend display sanitizer, ported byte-for-byte from legacy TrendingBoard.jsx.
// It is NOT the backend ingest sanitizer (see BLOCKERS.md, Phase 4 entry): the
// two have different semantics and the port keeps the display copy as-is.
export function sanitize(str: unknown): string {
  if (typeof str !== "string") return "";
  const withoutControls = [...str]
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code > 31 && code !== 127;
    })
    .join("");
  return withoutControls.replace(/[<>]/g, "").trim();
}
