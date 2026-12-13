// Read-edge vibe derivation (Phase 7, commit 115).
// Explicit genre -> vibe map applied in api/trending.js when the
// response is built. Unknown or absent genres map to null; the UI
// hides the vibe then. Nothing is guessed beyond this table.

const GENRE_VIBE_MAP = Object.freeze({
  "fantasy": "Fantasy",
  "fantasy fiction": "Fantasy",
  "epic fantasy": "Fantasy",
  "science fiction": "Sci-fi",
  "sci fi": "Sci-fi",
  "science fiction films": "Sci-fi",
  "romance": "Romance",
  "romance fiction": "Romance",
  "love stories": "Romance",
  "thriller": "Thriller",
  "suspense": "Thriller",
  "mystery": "Mystery",
  "mystery fiction": "Mystery",
  "detective fiction": "Mystery",
  "horror": "Horror",
  "horror fiction": "Horror",
  "ghost stories": "Horror",
  "historical fiction": "Historical",
  "adventure": "Adventure",
  "adventure stories": "Adventure",
  "young adult fiction": "Young adult",
  "young adult": "Young adult",
});

function normalizeGenreKey(genre) {
  return String(genre || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** Vibe label for a persisted genre, or null when unmapped/absent. */
export function deriveVibe(genre) {
  const key = normalizeGenreKey(genre);
  if (!key) return null;
  return GENRE_VIBE_MAP[key] ?? null;
}
