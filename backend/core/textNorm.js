// Shared text-normalization seam (061): one pipeline behind the two
// historically distinct policies. Fuzzy lookup (fuzzyMatch.js) strips
// diacritics and keeps apostrophes; canonical keys (hash.js) keep the
// composed form (diacritics become separators) and split apostrophes.
// The policies differ on purpose — parameterize, never unify them.
export function normalizeMatchText(rawValue, { stripDiacritics = false, keepApostrophe = false } = {}) {
  const source = String(rawValue ?? "");
  const prepared = stripDiacritics
    ? source.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    : source.normalize("NFKC");

  return prepared
    .toLowerCase()
    .replace(/<[^>]*>/g, " ")
    .replace(keepApostrophe ? /[^a-z0-9' ]/g : /[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
