<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import {
    isDefaultBoardFilters,
    normalizeSearchText,
    parseBoardFilters,
    sortLabel,
    type BoardFilters,
    type BoardSort,
  } from "$lib/board-filters";
  import { PLATFORM_CONFIG, PLATFORM_ORDER, type PlatformKey } from "$lib/platform-config";

  let {
    filters,
    platformCounts = {},
    genres = [],
    onSearchChange,
    onSortChange,
    onToggleSource,
    onGenreChange,
    onToggleWatch,
    onClearFilters,
    shownCount,
    totalCount,
    watchCount,
  }: {
    filters: BoardFilters;
    platformCounts?: Partial<Record<PlatformKey, number>>;
    genres?: string[];
    onSearchChange?: (q: string) => void;
    onSortChange?: (sort: BoardSort) => void;
    onToggleSource?: (key: PlatformKey) => void;
    onGenreChange?: (genre: string | null) => void;
    onToggleWatch?: (watch: boolean) => void;
    onClearFilters?: () => void;
    shownCount?: number;
    totalCount?: number;
    watchCount?: number;
  } = $props();

  const hasActiveFilters = $derived(!isDefaultBoardFilters(filters));

  // The genre filter exists only when the feed carries real genres (plus the
  // URL-supplied label while it is active, so it stays clearable). A URL label
  // that only differs in case/diacritics reuses the canonical feed label
  // instead of appearing as a duplicate option (sol-loop S3).
  const showGenre = $derived(genres.length > 0 || filters.genre !== null);
  const activeGenreLabel = $derived.by<string | null>(() => {
    if (!filters.genre) return null;
    return (
      genres.find((genre) => normalizeSearchText(genre) === normalizeSearchText(filters.genre)) ??
      filters.genre
    );
  });
  const genreOptions = $derived(
    activeGenreLabel && !genres.includes(activeGenreLabel)
      ? [...genres, activeGenreLabel]
      : genres,
  );

  const SORT_OPTIONS: BoardSort[] = ["board", "score", "mentions", "momentum", "recent"];

  const SEARCH_DEBOUNCE_MS = 250;

  // The input draft is local so typing stays immediate; the URL (filters.q)
  // updates after the debounce. Poll refreshes never touch this state, and an
  // external q change (back/forward, clear-all) re-syncs the draft.
  // svelte-ignore state_referenced_locally (initial draft seeds from the URL once; the effect below re-syncs external changes)
  let draft = $state(filters.q);
  // svelte-ignore state_referenced_locally
  let lastPropQ = filters.q;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The last value this component sent upward, raw as typed. The URL echoes
  // it back canonicalized (trimmed/collapsed), so an echo must not overwrite
  // the draft mid-word: typing "fourth ", pausing, then "wing" would lose
  // the space and search for "fourthwing" (sol-loop S1). A non-echo external
  // change also cancels any pending debounce so it cannot resurrect a
  // cleared search or overwrite a Back entry (sol-loop S2).
  // svelte-ignore state_referenced_locally
  let lastSentQ = filters.q;
  $effect(() => {
    if (filters.q !== lastPropQ) {
      lastPropQ = filters.q;
      const echo = parseBoardFilters(`q=${encodeURIComponent(lastSentQ)}`).q;
      if (filters.q === echo) return;
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
      lastSentQ = filters.q;
      draft = filters.q;
    }
  });
  $effect(
    () => () => {
      if (timer) clearTimeout(timer);
    },
  );

  function scheduleSearch(value: string) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      lastSentQ = value;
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
    lastSentQ = "";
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
          name="q"
          type="search"
          value={draft}
          placeholder="Title or author…"
          autocomplete="off"
          spellcheck="false"
          oninput={handleInput}
          class="min-h-11 min-w-0 flex-1 rounded-tag border border-white/15 bg-surface-2 px-3 font-data text-sm text-white placeholder:text-white/60"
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

    <div class="min-w-0">
      <label
        for="board-sort"
        class="font-data text-micro text-white/60 uppercase tracking-eyebrow block mb-2"
      >
        Sort boards by
      </label>
      <div class="relative">
        <select
          id="board-sort"
          name="sort"
          value={filters.sort}
          onchange={(event) => onSortChange?.((event.currentTarget as HTMLSelectElement).value as BoardSort)}
          class="min-h-11 w-full appearance-none rounded-tag border border-white/15 bg-surface-2 pl-3 pr-10 font-data text-sm text-white transition-colors hover:border-white/30"
        >
          {#each SORT_OPTIONS as sort (sort)}
            <option value={sort}>{sortLabel(sort)}</option>
          {/each}
        </select>
        <Icon
          name="chevron-down"
          size={16}
          class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/60"
        />
      </div>
    </div>

    {#if showGenre}
      <div class="min-w-0">
        <label
          for="board-genre"
          class="font-data text-micro text-white/60 uppercase tracking-eyebrow block mb-2"
        >
          Genre
        </label>
        <div class="relative">
          <select
            id="board-genre"
            name="genre"
            value={activeGenreLabel ?? ""}
            onchange={(event) => {
              const value = (event.currentTarget as HTMLSelectElement).value;
              onGenreChange?.(value.length > 0 ? value : null);
            }}
            class="min-h-11 w-full appearance-none rounded-tag border border-white/15 bg-surface-2 pl-3 pr-10 font-data text-sm text-white transition-colors hover:border-white/30"
          >
            <option value="">All genres</option>
            {#each genreOptions as genre (genre)}
              <option value={genre}>{genre}</option>
            {/each}
          </select>
          <Icon
            name="chevron-down"
            size={16}
            class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/60"
          />
        </div>
      </div>
    {/if}
  </div>

  <div class="mt-5">
    <span
      id="board-platforms-label"
      class="font-data text-micro text-white/60 uppercase tracking-eyebrow block mb-2"
    >
      Platforms
    </span>
    <div
      class="flex flex-wrap gap-2"
      role="group"
      aria-labelledby="board-platforms-label"
      aria-label="Filter by platform"
    >
      {#each PLATFORM_ORDER as key (key)}
        {@const isSelected = filters.sources.includes(key)}
        <button
          type="button"
          aria-pressed={isSelected}
          aria-label={isSelected
            ? `Remove ${PLATFORM_CONFIG[key].label}`
            : `Show only ${PLATFORM_CONFIG[key].label}`}
          onclick={() => onToggleSource?.(key)}
          class="vibe-pill min-h-11 {isSelected ? 'vibe-pill--active' : ''}"
        >
          {PLATFORM_CONFIG[key].label}
          {#if typeof platformCounts[key] === "number"}
            <span class="tabular-nums">({platformCounts[key]})</span>
          {/if}
        </button>
      {/each}
    </div>
    <p class="font-data text-micro text-white/50 mt-2">
      {filters.sources.length === 0
        ? "No platform selected shows all three boards."
        : "Selected platforms only."}
    </p>
  </div>

  <div class="mt-5">
    <span
      id="board-watch-label"
      class="font-data text-micro text-white/60 uppercase tracking-eyebrow block mb-2"
    >
      Saved titles
    </span>
    <div role="group" aria-labelledby="board-watch-label" aria-label="Filter by watchlist">
      <button
        type="button"
        aria-pressed={filters.watch === true}
        aria-label={filters.watch
          ? `Show all titles, ${watchCount ?? 0} saved`
          : `Show only your watchlist, ${watchCount ?? 0} saved`}
        onclick={() => onToggleWatch?.(filters.watch !== true)}
        class="vibe-pill min-h-11 {filters.watch ? 'vibe-pill--active' : ''}"
      >
        <Icon name="bookmark" size={12} fill={filters.watch ? "currentColor" : "none"} />
        Watchlist only
        {#if typeof watchCount === "number"}
          <span class="tabular-nums">({watchCount})</span>
        {/if}
      </button>
    </div>
    <p class="font-data text-micro text-white/50 mt-2">
      Bookmark a title to save it here. Saved titles stay on this device.
    </p>
  </div>

  {#if hasActiveFilters}
    <div class="flex flex-wrap items-center gap-3 mt-4">
      {#if typeof shownCount === "number" && typeof totalCount === "number"}
        <p role="status" class="font-data text-xs text-white/60 tabular-nums">
          Showing {shownCount} of {totalCount} titles.
        </p>
      {/if}
      {#if hasActiveFilters}
        <button
          type="button"
          onclick={() => onClearFilters?.()}
          class="ml-auto inline-flex min-h-11 items-center rounded-tag border border-signal px-4 font-data text-xs font-bold text-white transition-colors hover:bg-signal/10"
        >
          Clear all filters
        </button>
      {/if}
    </div>
  {/if}
</div>
