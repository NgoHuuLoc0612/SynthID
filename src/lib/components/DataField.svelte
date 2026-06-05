<script lang="ts">
  import { copyToClipboard } from '$lib/stores';

  export let label: string;
  export let value: string | number | boolean | null | undefined;
  export let masked = false;
  export let mono = true;
  export let color: string | undefined = undefined;
  export let badge: string | undefined = undefined;

  let showMasked = false;

  $: displayValue = (() => {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
  })();

  $: maskedValue = masked && !showMasked
    ? displayValue.replace(/./g, '•').slice(0, 16)
    : displayValue;

  async function copy() {
    if (displayValue && displayValue !== '—') {
      await copyToClipboard(displayValue, label);
    }
  }
</script>

<div class="data-row group/field cursor-default">
  <span class="text-[10px] font-mono tracking-wider text-muted-foreground uppercase">{label}</span>
  <div class="flex items-center gap-1.5 max-w-[60%]">
    {#if badge}
      <span class="tag-pill text-[9px]">{badge}</span>
    {/if}
    <span
      class="text-xs truncate"
      class:font-mono={mono}
      style={color ? `color: hsl(${color});` : ''}
      title={displayValue}
    >
      {maskedValue}
    </span>
    {#if masked}
      <button
        class="text-muted-foreground hover:text-foreground transition-colors ml-0.5"
        on:click|stopPropagation={() => showMasked = !showMasked}
        title={showMasked ? 'Hide' : 'Reveal'}
      >
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          {#if showMasked}
            <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
            <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
          {:else}
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          {/if}
        </svg>
      </button>
    {/if}
    {#if displayValue !== '—'}
      <button
        class="opacity-0 group-hover/field:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
        on:click|stopPropagation={copy}
        title="Copy"
      >
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
        </svg>
      </button>
    {/if}
  </div>
</div>
