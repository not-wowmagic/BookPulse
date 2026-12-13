// Read-edge buy search URLs (Phase 7, commit 116).
// Derived purely from the book title + author as retailer SEARCH
// links. No affiliate parameters, no placeholder destinations:
// every URL is a real search page on the retailer's own site.

const RETAILERS = Object.freeze([
  ["shopee", (q) => `https://shopee.ph/search?keyword=${q}`],
  ["lazada", (q) => `https://www.lazada.com.ph/catalog/?q=${q}`],
  ["fullyBooked", (q) => `https://www.fullybookedonline.com/search?q=${q}`],
]);

/** Stable-ordered {shopee, lazada, fullyBooked} search URLs for a book. */
export function buildBuySearchUrls({ title, author } = {}) {
  const query = [title, author]
    .map((part) => String(part || "").trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join(" ");
  const encoded = encodeURIComponent(query);
  return Object.fromEntries(RETAILERS.map(([key, build]) => [key, build(encoded)]));
}
