import { normalizeMatchText } from "./textNorm.js";

function normalizeToken(rawValue) {
  return normalizeMatchText(rawValue);
}

export function canonicalBookKey(title, author) {
  const normalizedTitle = normalizeToken(title);
  const normalizedAuthor = normalizeToken(author);

  if (!normalizedTitle) {
    throw new Error("canonicalBookKey() requires title");
  }

  return `${normalizedTitle}::${normalizedAuthor || "unknown"}`;
}

export function normalizedText(rawValue) {
  return normalizeToken(rawValue);
}
