// Curated Filipino-author list (Phase 7, commit 110).
// Single source of truth for books.is_ph_author: an author is PH only
// when listed here, with per-name provenance. Absent names default to
// false at ingest and in the backfill; never guessed from a name shape.
// To add an author, add an entry with a real citation and a test.

export const PH_AUTHOR_ENTRIES = Object.freeze([
  {
    name: "Budjette Tan",
    source: "Filipino comic-book writer, co-creator of Trese",
    citation: "https://en.wikipedia.org/wiki/Budjette_Tan",
  },
  {
    name: "Patricia Evangelista",
    source: "Filipino journalist and author of Some People Need Killing",
    citation: "https://en.wikipedia.org/wiki/Patricia_Evangelista",
  },
  {
    name: "Miguel Syjuco",
    source: "Filipino author of Ilustrado",
    citation: "https://en.wikipedia.org/wiki/Miguel_Syjuco",
  },
  {
    name: "F. Sionil José",
    source: "Filipino novelist, National Artist of the Philippines for Literature",
    citation: "https://en.wikipedia.org/wiki/F._Sionil_Jos%C3%A9",
  },
  {
    name: "Nick Joaquin",
    source: "Filipino writer, National Artist of the Philippines for Literature",
    citation: "https://en.wikipedia.org/wiki/Nick_Joaquin",
  },
  {
    name: "Carlos Bulosan",
    source: "Filipino-American writer, author of America Is in the Heart",
    citation: "https://en.wikipedia.org/wiki/Carlos_Bulosan",
  },
  {
    name: "Bienvenido N. Santos",
    source: "Filipino writer and National Artist of the Philippines for Literature",
    citation: "https://en.wikipedia.org/wiki/Bienvenido_Santos",
  },
  {
    name: "N.V.M. Gonzalez",
    source: "Filipino fictionist and National Artist of the Philippines for Literature",
    citation: "https://en.wikipedia.org/wiki/N._V._M._Gonzalez",
  },
]);

/** Lowercase, diacritic-free, punctuation-free form used for matching. */
export function normalizeAuthorName(author) {
  return String(author || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const PH_AUTHOR_KEYS = new Set(PH_AUTHOR_ENTRIES.map((entry) => normalizeAuthorName(entry.name)));

/** True only for curated names; false for everyone else, including unknown. */
export function isPhilippineAuthor(author) {
  const key = normalizeAuthorName(author);
  return key.length > 0 && PH_AUTHOR_KEYS.has(key);
}
