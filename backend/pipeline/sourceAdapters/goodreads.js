import { makeSourceAdapter } from "./shared.js";

export const fetchGoodreadsSource = makeSourceAdapter({
  sourceName: "goodreads",
  label: "Goodreads",
  endpointKey: "GOODREADS_TRENDS_ENDPOINT",
  tokenKey: "GOODREADS_API_TOKEN",
});
