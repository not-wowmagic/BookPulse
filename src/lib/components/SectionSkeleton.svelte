<script lang="ts">
  // Minimal section placeholder, same as the legacy Suspense fallback (App.jsx):
  // a centered spinner with role=status and the "Loading section" label.
  let { label = "Loading section" }: { label?: string } = $props();
</script>

<div class="flex items-center justify-center min-h-96" role="status" aria-label={label}>
  <div class="w-6 h-6 border-2 border-signal border-t-transparent rounded-full animate-spin"></div>
</div>
