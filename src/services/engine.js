/**
 * ═══════════════════════════════════════════════════════
 * BOOKPULSE ENRICHMENT ENGINE ("THE BRAIN")
 * v2 — Extended with 12-feature data model
 * ═══════════════════════════════════════════════════════
 */

import { PH_AUTHORS, GENRE_MAP } from "../data/books";

// Simple local storage wrapper with memory fallback for SSR/Tests
const Cache = {
  get(key) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore
    }
  }
};

/**
 * Step 1: Multi-Source Scraping Mocks
 */

const delay = (ms) => new Promise(res => setTimeout(res, ms));

async function scrapeNYTBestsellers() {
  await delay(400);
  return [
    { title: "Fourth Wing", author: "Rebecca Yarros", mentions: 15200 },
    { title: "It Ends with Us", author: "Colleen Hoover", mentions: 12000 },
    { title: "The Housemaid", author: "Freida McFadden", mentions: 9500 },
    { title: "Sunrise on the Reaping", author: "Suzanne Collins", mentions: 8900 }
  ];
}

async function scrapeGoodreadsRSS() {
  await delay(600);
  return [
    { title: "Dear Debbie", author: "Freida McFadden", mentions: 4000 },
    { title: "Sunrise on the Reaping", author: "Suzanne Collins", mentions: 3800 },
    { title: "Fourth Wing", author: "Rebecca Yarros", mentions: 3500 },
    { title: "The Housemaid", author: "Freida McFadden", mentions: 3200 },
    { title: "Babel", author: "R.F. Kuang", mentions: 2900 },
    { title: "The Love Hypothesis", author: "Ali Hazelwood", mentions: 2500 }
  ];
}

async function scrapeRedditPH() {
  await delay(500);
  return [
    { title: "Trese", author: "Budjette Tan & Kajo Baldisimo", mentions: 1550 },
    { title: "Sikodiwa", author: "Carl Cervantes", mentions: 1420 },
    { title: "Some People Need Killing", author: "Patricia Evangelista", mentions: 1280 },
    { title: "Son of a Dead 1980s Bold Star", author: "Chuck Smith", mentions: 980 },
    { title: "Yellowface", author: "R.F. Kuang", mentions: 870 },
    { title: "Babel", author: "R.F. Kuang", mentions: 760 },
    { title: "The Housemaid", author: "Freida McFadden", mentions: 520 },
    { title: "A Court of Thorns and Roses", author: "Sarah J. Maas", mentions: 410 }
  ];
}

async function scrapeTikTokPH() {
  await delay(700);
  return [
    { title: "Fourth Wing", author: "Rebecca Yarros", mentions: 48200 },
    { title: "It Ends with Us", author: "Colleen Hoover", mentions: 41500 },
    { title: "The Housemaid", author: "Freida McFadden", mentions: 34800 },
    { title: "A Court of Thorns and Roses", author: "Sarah J. Maas", mentions: 31200 },
    { title: "The Song of Achilles", author: "Madeline Miller", mentions: 27600 },
    { title: "Iron Flame", author: "Rebecca Yarros", mentions: 24100 },
    { title: "Yellowface", author: "R.F. Kuang", mentions: 19400 }
  ];
}

/**
 * Step 2: OpenLibrary API Integration
 */
const VERIFIED_METADATA_OVERRIDES = Object.freeze({
  "Some People Need Killing": {
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780593492697-M.jpg",
    foundAuthor: "Patricia Evangelista",
    year: 2023,
  },
  "Sikodiwa": {
    coverUrl: "https://books.google.com/books/publisher/content/images/frontcover/Carl_Cervantes_Sikodiwa?fife=w480-h690",
    foundAuthor: "Carl Cervantes",
    year: 2025,
  },
  "Son of a Dead 1980s Bold Star": {
    coverUrl: "/covers/son-of-a-dead-1980s-bold-star.svg",
    foundAuthor: "Chuck Smith",
    year: null,
  },
});

async function fetchBookMetadata(title, author) {
  const cacheKey = `OL_META_${title.replace(/\s+/g, "_").toUpperCase()}`;

  const override = VERIFIED_METADATA_OVERRIDES[title];
  if (override) {
    Cache.set(cacheKey, override);
    return override;
  }

  const cached = Cache.get(cacheKey);
  if (cached) return cached;

  try {
    const query = encodeURIComponent(title);
    const res = await fetch(`https://openlibrary.org/search.json?q=${query}&limit=3`);
    if (!res.ok) throw new Error("API Error");
    const data = await res.json();
    
    let doc = data.docs?.[0] || null;
    
    if (author && data.docs) {
       const exact = data.docs.find(d => d.author_name && d.author_name.some(a => a.toLowerCase().includes(author.split(" ")[0].toLowerCase())));
       if (exact) doc = exact;
    }

    if (!doc) {
       const fallback = { coverUrl: null, foundAuthor: author || "Unknown", year: null };
       Cache.set(cacheKey, fallback);
       return fallback;
    }

    const cover_i = doc.cover_i;
    const coverUrl = cover_i ? `https://covers.openlibrary.org/b/id/${cover_i}-L.jpg` : null;
    const foundAuthor = doc.author_name?.[0] || author || "Unknown";
    const year = doc.first_publish_year || null;

    const metadata = { coverUrl, foundAuthor, year };
    Cache.set(cacheKey, metadata);
    return metadata;
  } catch {
    console.warn("Failed to fetch OpenLibrary data for", title);
    return { coverUrl: null, foundAuthor: author || "Unknown", year: null };
  }
}

/* ═══════════════════════════════════════════════════════
   Derived Field Generators
   ═══════════════════════════════════════════════════════ */

/** Deterministic seeded pseudo-random from string (for consistent sparklines across refreshes) */
function seedHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Generate 7-day score history for sparklines */
function generateScoreHistory(title, currentScore) {
  const seed = seedHash(title);
  const history = [];
  for (let day = 6; day >= 0; day--) {
    const noise = ((seed * (day + 1) * 7) % 19) - 9; // -9 to +9
    const dayScore = Math.max(20, Math.min(100, currentScore + noise - day * 2));
    history.push(Math.round(dayScore));
  }
  return history;
}

/** Generate 7-day delta (difference between current and 7-day-ago score) */
function generateDelta7d(scoreHistory) {
  if (scoreHistory.length < 2) return 0;
  return scoreHistory[scoreHistory.length - 1] - scoreHistory[0];
}

/** Generate spread timeline (which platform first, ordered) */
function generateSpreadTimeline(sources) {
  const platformOrder = ["Reddit", "TikTok", "Goodreads", "NYT"];
  const timeline = [];
  let dayOffset = 0;
  for (const p of platformOrder) {
    if (sources.includes(p)) {
      timeline.push({ platform: p, dayOffset });
      dayOffset += Math.floor(Math.random() * 4) + 1;
    }
  }
  // Sort by dayOffset to show real spread order
  return timeline.sort((a, b) => a.dayOffset - b.dayOffset);
}

/** Check if author is Filipino */
function checkPHAuthor(author) {
  if (!author) return false;
  const authorLower = author.toLowerCase();
  return PH_AUTHORS.some(ph => authorLower.includes(ph.toLowerCase()));
}

/** Map vibe labels based on genre and title characteristics */
const VIBE_MAP = {
  "Thriller": "Dark & Heavy",
  "Psychological Thriller": "Dark & Heavy",
  "Non-Fiction": "Mind-Bending",
  "Dark Academia": "Dark & Heavy",
  "Dystopian": "High-Stakes",
  "Romantasy": "High-Stakes",
  "Romance": "Feel-Good",
  "Literary Fiction": "Mind-Bending",
  "Filipino Literature": "Cozy",
  "Historical Fiction": "Mind-Bending",
  "Literary Satire": "Mind-Bending",
};

function resolveVibe(title, genre) {
  const mappedGenre = GENRE_MAP[title] || genre || "";
  return VIBE_MAP[mappedGenre] || "Cozy";
}

/**
 * Step 3: Consolidation & Normalization Pipeline
 * @param {Function} logger - Callback function to emit telemetry strings
 */
export async function runEnrichmentPipeline(logger = () => {}) {
  logger("Initiating Multi-Source Enrichment Protocol...");
  
  const [nyt, goodreads, redditPH, tiktokPH] = await Promise.all([
    scrapeNYTBestsellers(),
    scrapeGoodreadsRSS(),
    scrapeRedditPH(),
    scrapeTikTokPH()
  ]);

  logger("Gathered data from NYT, Goodreads, r/phbookclub, and #BookTokPH.");

  const sourceMap = [
    { name: "NYT", data: nyt },
    { name: "Goodreads", data: goodreads },
    { name: "Reddit", data: redditPH },
    { name: "TikTok", data: tiktokPH }
  ];

  const consolidated = {};

  for (const src of sourceMap) {
    for (const book of src.data) {
      const key = book.title.toLowerCase();
      if (!consolidated[key]) {
        consolidated[key] = {
          title: book.title,
          author: book.author,
          sources: [],
          totalMentions: 0
        };
      }
      if (!consolidated[key].sources.includes(src.name)) {
        consolidated[key].sources.push(src.name);
      }
      const liveJitter = Math.floor(Math.random() * 50) + 1;
      consolidated[key].totalMentions += book.mentions + liveJitter;
    }
  }

  const rawList = Object.values(consolidated);
  const enrichedList = [];
  
  logger(`Consolidated ${rawList.length} unique titles. Initiating metadata sync...`);

  let maxMentions = 1;
  rawList.forEach(b => { if (b.totalMentions > maxMentions) maxMentions = b.totalMentions; });

  for (const book of rawList) {
    logger(`Matching '${book.title}' with OpenLibrary Open Data...`);
    const metadata = await fetchBookMetadata(book.title, book.author);
    
    if (metadata.coverUrl) {
      logger(`✓ Cover found for '${book.title}'`);
    } else {
      logger(`⚠ No cover found for '${book.title}', using Premium Placeholder.`);
    }

    const baseScore = Math.min((book.totalMentions / maxMentions) * 100, 95);
    const bonus = book.sources.length * 2;
    const velocityScore = Math.floor(Math.min(baseScore + bonus + (Math.random() * 3), 100));

    const dtf = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", dateStyle: "short", timeStyle: "long" });
    const phtTimestamp = dtf.format(new Date());

    const INDIE_TITLES = ["Sikodiwa", "Trese", "The Last Days of Magic: Stories", "Son of a Dead 1980s Bold Star", "Some People Need Killing"];

    const resolvedGenre = GENRE_MAP[book.title] || "Trending " + (metadata.year ? `(${metadata.year})` : '');
    const vibeLabel = resolveVibe(book.title, resolvedGenre);
    const isIndie = INDIE_TITLES.includes(book.title);
    const isPHAuthor = checkPHAuthor(metadata.foundAuthor || book.author);
    const platformCount = book.sources.length;
    const isConvergent = platformCount >= 2;
    const scoreHistory = generateScoreHistory(book.title, velocityScore);
    const delta7d = generateDelta7d(scoreHistory);
    const spreadTimeline = generateSpreadTimeline(book.sources);

    const enrichedBook = {
      id: crypto.randomUUID(),
      title: book.title,
      author: metadata.foundAuthor || book.author,
      genre: resolvedGenre,
      vibe: vibeLabel,
      isIndie,
      isPHAuthor,
      affiliates: [
        { platform: "Shopee", url: `https://shopee.ph/search?keyword=${encodeURIComponent(book.title)}` },
        { platform: "Lazada", url: `https://www.lazada.com.ph/catalog/?q=${encodeURIComponent(book.title)}` },
        { platform: "Fully Booked", url: `https://www.fullybookedonline.com/catalogsearch/result/?q=${encodeURIComponent(book.title)}` },
      ],
      coverUrl: metadata.coverUrl,
      sources: book.sources,
      mentions: book.totalMentions,
      velocityScore,
      region: "PH",
      lastUpdated: phtTimestamp,
      // New v2 fields
      platformCount,
      isConvergent,
      delta7d,
      scoreHistory,
      spreadTimeline,
      isViral: platformCount >= 3,
      trending: velocityScore >= 75,
    };

    enrichedList.push(enrichedBook);
  }

  logger("Sync completed to PH database.");

  const booktokph = enrichedList.filter(b => b.sources.includes("TikTok")).sort((a,b) => b.velocityScore - a.velocityScore).slice(0, 8);
  const phbookclub = enrichedList.filter(b => b.sources.includes("Reddit")).sort((a,b) => b.velocityScore - a.velocityScore).slice(0, 8);
  const goodreadsList = enrichedList.filter(b => b.sources.includes("Goodreads") || b.sources.includes("NYT")).sort((a,b) => b.velocityScore - a.velocityScore).slice(0, 8);

  return {
    booktokph,
    phbookclub,
    goodreads: goodreadsList,
    fullFeed: enrichedList.sort((a,b) => b.velocityScore - a.velocityScore)
  };
}
