<script lang="ts">
  import { copyNotification } from '$lib/stores';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
</script>

{#if $copyNotification}
  <div
    class="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border"
    style="background: hsl(var(--void-700)); border-color: hsl(var(--neon-green)/0.5); box-shadow: 0 0 20px hsl(var(--neon-green)/0.2);"
    in:fly={{ y: 20, duration: 200, easing: cubicOut }}
    out:fly={{ y: 20, duration: 150, easing: cubicOut }}
  >
    <svg class="w-4 h-4 text-neon-green flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <polyline points="20 6 9 17 4 12" />
    </svg>
    <div>
      <p class="text-xs font-medium" style="color: hsl(var(--neon-green))">Copied to clipboard</p>
      <p class="text-xs text-muted-foreground font-mono truncate max-w-[200px]">{$copyNotification.text.slice(0, 30)}{$copyNotification.text.length > 30 ? '…' : ''}</p>
    </div>
  </div>
{/if}
