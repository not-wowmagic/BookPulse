import { makeSourceAdapter } from "./shared.js";

export const fetchTikTokSource = makeSourceAdapter({
  sourceName: "tiktok",
  label: "TikTok",
  endpointKey: "TIKTOK_TRENDS_ENDPOINT",
  tokenKey: "TIKTOK_API_TOKEN",
});
