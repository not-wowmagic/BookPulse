<script lang="ts">
  import BookDetailHeader from "$lib/components/BookDetailHeader.svelte";
  import BookScoreBlock from "$lib/components/BookScoreBlock.svelte";
  import SourceBreakdown from "$lib/components/SourceBreakdown.svelte";
  import BookDetailChart from "$lib/components/BookDetailChart.svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  const book = $derived(data.kind === "ok" ? data.payload.book : null);
  const headTitle = $derived(
    book ? `${book.title} by ${book.author} · BookPulse` : "BookPulse",
  );
  // Real fields only: title, author, score, mentions, cover. No invented copy.
  const headDescription = $derived(
    book
      ? `${book.title} by ${book.author}. Trend score ${book.trendScore}/100, ${book.mentions24h} mentions in the last 24 hours.`
      : "BookPulse",
  );
</script>

<svelte:head>
  <title>{headTitle}</title>
  <meta name="description" content={headDescription} />
  <meta property="og:title" content={headTitle} />
  <meta property="og:description" content={headDescription} />
  <meta property="og:type" content="book" />
  {#if book?.coverUrl}
    <meta property="og:image" content={book.coverUrl} />
  {/if}
</svelte:head>

<main id="book-detail" tabindex="-1">
  {#if data.kind === "ok"}
    <div class="bg-black">
      <div class="container-bp pt-8">
        <a
          href="/"
          class="inline-flex items-center min-h-11 px-2 font-data text-micro text-white/50 uppercase tracking-widest transition-colors hover:text-white"
        >
          Back to the board
        </a>
      </div>
    </div>
    <BookDetailHeader book={data.payload.book} mode={data.payload.mode} />
    <BookScoreBlock book={data.payload.book} />
    <SourceBreakdown breakdown={data.payload.sourceBreakdown} />
    <BookDetailChart
      series={data.payload.series}
      seriesStatus={data.payload.seriesStatus}
      seriesDays={data.payload.seriesDays}
      bookTitle={data.payload.book.title}
    />
  {:else if data.kind === "warming"}
    <section class="bg-black section-bp" aria-label="Snapshot warming">
      <div class="container-bp">
        <p class="font-data text-xs text-white/50" role="status">{data.message}</p>
      </div>
    </section>
  {:else}
    <section class="bg-black section-bp" aria-label="Book unavailable">
      <div class="container-bp">
        <p class="font-data text-xs text-white/50" role="alert">{data.message}</p>
      </div>
    </section>
  {/if}
</main>
