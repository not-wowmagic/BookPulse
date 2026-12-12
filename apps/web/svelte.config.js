import adapter from "@sveltejs/adapter-vercel";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // Pinned: adapter-vercel refuses local Node 24 without a runtime; CI/node22 matches.
    adapter: adapter({ runtime: "nodejs22.x" }),
    prerender: {
      // Interim (074): layout skip link targets #trending-board, which lands at 082.
      // Restored to strict fail at 091 once the target exists.
      handleMissingId: "warn",
    },
  },
};

export default config;
