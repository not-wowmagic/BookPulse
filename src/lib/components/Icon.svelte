<script lang="ts">
  import { ICON_PATHS, type IconName } from "./icon-paths";

  let {
    name,
    size = 24,
    class: className = "",
    fill,
  }: { name: IconName; size?: number; class?: string; fill?: string } = $props();
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={fill ?? "none"}
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  class={className}
  aria-hidden="true"
>
  <!-- Icon nodes are trusted static strings from icon-paths.ts. -->
  {@html ICON_PATHS[name]}
</svg>
