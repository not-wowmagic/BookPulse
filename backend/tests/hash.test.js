import test from "node:test";
import assert from "node:assert/strict";
import { canonicalBookKey } from "../core/hash.js";

// Characterization (061): canonical keys are a frozen contract (demo fixture
// + DB unique key). Golden values captured from the unmodified hash.js —
// note hash normalization differs from fuzzyMatch on purpose: diacritics
// become spaces (jos) and apostrophes split (o brien), unlike the fuzzy
// lookup normalization (jose / o'brien).
test("canonicalBookKey lowercases, collapses whitespace, strips tags/punctuation", () => {
  assert.equal(canonicalBookKey("The  Housemaid", "Freida McFadden"), "the housemaid::freida mcfadden");
  assert.equal(canonicalBookKey("<b>Dune</b>", "Frank Herbert"), "dune::frank herbert");
});

test("canonicalBookKey golden: diacritics and apostrophes become separators", () => {
  assert.equal(canonicalBookKey("Café: Édition!", "O'Brien"), "caf dition::o brien");
  assert.equal(canonicalBookKey("José", "José"), "jos::jos");
});

test("canonicalBookKey falls back to unknown author and requires a title", () => {
  assert.equal(canonicalBookKey("Fourth Wing", null), "fourth wing::unknown");
  assert.equal(canonicalBookKey("Fourth Wing", ""), "fourth wing::unknown");
  assert.throws(() => canonicalBookKey("", "Someone"), /canonicalBookKey\(\) requires title/);
  assert.throws(() => canonicalBookKey(null, "Someone"), /canonicalBookKey\(\) requires title/);
});
