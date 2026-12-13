<script lang="ts">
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
    <section class="bg-black section-bp" aria-label={`Book details for ${data.payload.book.title}`}>
      <div class="container-bp">
        <h1 class="font-heading text-3xl md:text-5xl font-bold text-white tracking-tight">
          {data.payload.book.title}
        </h1>
        <p class="font-drama text-xl md:text-2xl text-white/50 mt-3">
          by {data.payload.book.author}
        </p>
      </div>
    </section>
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
