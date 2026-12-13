import { makeSourceAdapter } from "./shared.js";

export const fetchRedditSource = makeSourceAdapter({
  sourceName: "reddit",
  label: "Reddit",
  endpointKey: "REDDIT_TRENDS_ENDPOINT",
  tokenKey: "REDDIT_API_TOKEN",
});
