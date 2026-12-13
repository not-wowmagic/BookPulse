<script lang="ts">
  import "../app.css";
  import type { Snippet } from "svelte";
  import Navbar from "$lib/components/Navbar.svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div class="noise-overlay" aria-hidden="true"></div>

<a
  href="#trending-board"
  class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[10000] focus:bg-signal focus:text-white focus:px-4 focus:py-3 focus:min-h-11 focus:rounded-icon focus:font-heading focus:text-sm focus:font-bold"
>
  Skip to trending books
</a>

<Navbar />

{@render children()}
