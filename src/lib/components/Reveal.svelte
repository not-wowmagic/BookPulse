<script lang="ts">
  import type { Snippet } from "svelte";
  import { reveal } from "$lib/reveal-action";

  let {
    as = "div",
    class: className = "",
    delay = 0,
    y = 24,
    scale = 1,
    duration = 600,
    rootMargin = "0px 0px -15% 0px",
    children,
    ...rest
  }: {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    delay?: number;
    y?: number;
    scale?: number;
    duration?: number;
    rootMargin?: string;
    children?: Snippet;
    [key: string]: unknown;
  } = $props();
</script>

<svelte:element
  this={as}
  class={className || undefined}
  use:reveal={{ delay, y, scale, duration, rootMargin }}
  {...rest}
>
  {@render children?.()}
</svelte:element>
