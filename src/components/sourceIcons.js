import { Hash, MessageCircle, BookOpen } from "lucide-react";
import { SOURCE_DISPLAY } from "../services/sourceMeta";

/**
 * Source icon lookup keyed by the label `normalizeTrendingResponse` actually
 * emits (BookTokPH / r/phbookclub / Goodreads), derived from SOURCE_DISPLAY so
 * the two maps cannot drift apart.
 */
const ICON_BY_CONTRACT_KEY = {
  TikTok: Hash,
  Reddit: MessageCircle,
  Goodreads: BookOpen,
};

export const SOURCE_ICONS = Object.freeze(
  Object.fromEntries(
    Object.entries(SOURCE_DISPLAY).map(([contractKey, label]) => [label, ICON_BY_CONTRACT_KEY[contractKey]])
  )
);
