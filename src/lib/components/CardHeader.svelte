<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  export let icon: string;
  export let title: string;
  export let subtitle: string;
  export let color: string = 'var(--neon-cyan)';
  export let expanded = true;
  const dispatch = createEventDispatcher();
</script>

<button
  class="w-full flex items-center justify-between px-4 py-3 border-b transition-colors hover:bg-[hsl(var(--void-600)/0.3)]"
  style="border-color: hsl({color}/0.2);"
  on:click={() => dispatch('toggle')}
>
  <div class="flex items-center gap-2.5">
    <div class="w-7 h-7 rounded flex items-center justify-center text-sm"
         style="background: hsl({color}/0.15); border: 1px solid hsl({color}/0.3);">
      {icon}
    </div>
    <div class="text-left">
      <p class="text-xs font-bold display tracking-wide" style="color: hsl({color});">{title}</p>
      <p class="text-[10px] text-muted-foreground font-mono">{subtitle}</p>
    </div>
  </div>
  <svg
    class="w-4 h-4 text-muted-foreground transition-transform duration-200"
    class:rotate-180={!expanded}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
  >
    <polyline points="18 15 12 9 6 15"/>
  </svg>
</button>
