<script lang="ts">
  import "../app.css";
  import { navigating, page } from "$app/state";
  import type { Snippet } from "svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import BookDetailSkeleton from "$lib/components/BookDetailSkeleton.svelte";

  let { children }: { children: Snippet } = $props();

  // The skip link has one target per route: the board on home, the detail
  // article on /book/[key] (where #trending-board does not exist).
  const isBookDetail = $derived(page.url.pathname.startsWith("/book/"));
  // While a client navigation to a book is in flight, hold the detail layout
  // skeleton instead of the previous page (135; no +loading file exists).
  const navigatingToBook = $derived(
    navigating?.to?.url.pathname.startsWith("/book/") ?? false,
  );
</script>

<div class="noise-overlay" aria-hidden="true"></div>

<a
  href={isBookDetail ? "#book-detail" : "#trending-board"}
  class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[10000] focus:bg-signal focus:text-white focus:px-4 focus:py-3 focus:min-h-11 focus:rounded-icon focus:font-heading focus:text-sm focus:font-bold"
>
  {isBookDetail ? "Skip to book details" : "Skip to trending books"}
</a>

<Navbar />

{#if navigatingToBook}
  <BookDetailSkeleton />
{:else}
  {@render children()}
{/if}
