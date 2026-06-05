<script lang="ts">
  import type { Quote } from '$lib/types';
  import { copyToClipboard } from '$lib/stores';

  export let quote: Quote;
</script>

<div class="relative overflow-hidden rounded-lg p-5" style="background: hsl(var(--void-700)/0.6); border: 1px solid hsl(45 100% 60%/0.2);">
  <!-- Big quote mark -->
  <div class="absolute top-2 left-3 text-6xl font-serif leading-none select-none" style="color: hsl(45 100% 60%/0.15);">"</div>

  <div class="relative z-10 pl-6">
    <blockquote class="text-sm leading-relaxed text-muted-foreground italic mb-3">
      "{quote.content}"
    </blockquote>
    <div class="flex items-center justify-between">
      <div>
        <p class="text-xs font-bold" style="color: hsl(45 100% 60%);">— {quote.author}</p>
        <div class="flex gap-1 mt-1 flex-wrap">
          {#each quote.tags.slice(0, 3) as tag}
            <span class="inline-block px-1.5 py-0.5 rounded text-[9px] font-mono" style="background: hsl(45 100% 60%/0.1); color: hsl(45 100% 60%/0.7); border: 1px solid hsl(45 100% 60%/0.2);">{tag}</span>
          {/each}
        </div>
      </div>
      <button
        class="p-1.5 rounded transition-colors text-muted-foreground hover:text-foreground"
        on:click={() => copyToClipboard(`"${quote.content}" — ${quote.author}`, 'Quote')}
        title="Copy quote"
      >
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
        </svg>
      </button>
    </div>
  </div>

  <!-- Right quote mark -->
  <div class="absolute bottom-2 right-3 text-6xl font-serif leading-none select-none rotate-180" style="color: hsl(45 100% 60%/0.15);">"</div>
</div>
