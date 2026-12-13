<script lang="ts">
  import type { BoardFilters } from "$lib/board-filters";

  let {
    filters,
    onSearchChange,
  }: {
    filters: BoardFilters;
    onSearchChange?: (q: string) => void;
  } = $props();

  const SEARCH_DEBOUNCE_MS = 250;

  // The input draft is local so typing stays immediate; the URL (filters.q)
  // updates after the debounce. Poll refreshes never touch this state, and an
  // external q change (back/forward, clear-all) re-syncs the draft.
  // svelte-ignore state_referenced_locally (initial draft seeds from the URL once; the effect below re-syncs external changes)
  let draft = $state(filters.q);
  // svelte-ignore state_referenced_locally
  let lastPropQ = filters.q;
  $effect(() => {
    if (filters.q !== lastPropQ) {
      lastPropQ = filters.q;
      draft = filters.q;
    }
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(
    () => () => {
      if (timer) clearTimeout(timer);
    },
  );

  function scheduleSearch(value: string) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      onSearchChange?.(value);
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleInput(event: Event) {
    draft = (event.currentTarget as HTMLInputElement).value;
    scheduleSearch(draft);
  }

  function clearSearch() {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
    draft = "";
    onSearchChange?.("");
  }
</script>

<div class="board-filter-bar" role="search" aria-label="Search and filter trending books">
  <div class="flex flex-wrap items-end gap-3">
    <div class="min-w-0 flex-1 basis-64">
      <label
        for="board-search"
        class="font-data text-micro text-white/60 uppercase tracking-eyebrow block mb-2"
      >
        Search title or author
      </label>
      <div class="flex gap-2">
        <input
          id="board-search"
          type="search"
          value={draft}
          placeholder="Title or author"
          autocomplete="off"
          spellcheck="false"
          oninput={handleInput}
          class="min-h-11 min-w-0 flex-1 rounded-tag border border-white/15 bg-surface-2 px-3 font-data text-sm text-white placeholder:text-white/40"
        />
        {#if draft.length > 0}
          <button
            type="button"
            onclick={clearSearch}
            aria-label="Clear search"
            class="inline-flex min-h-11 shrink-0 items-center rounded-tag border border-white/15 px-3 font-data text-xs text-white/70 transition-colors hover:border-signal/60 hover:text-white"
          >
            Clear
          </button>
        {/if}
      </div>
    </div>
  </div>
</div>
