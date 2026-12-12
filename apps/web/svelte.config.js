import adapter from "@sveltejs/adapter-vercel";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // Pinned: adapter-vercel refuses local Node 24 without a runtime; CI/node22 matches.
    adapter: adapter({ runtime: "nodejs22.x" }),
  },
};

export default config;
