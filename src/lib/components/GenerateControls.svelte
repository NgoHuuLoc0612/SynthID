<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { InfoType, Locale } from '$lib/types';

  export let config: {
    types: InfoType[];
    locale: Locale;
    count: number;
    includeRealIp: boolean;
    includeQuote: boolean;
    includeRandomUser: boolean;
  };
  export let generating = false;
  export let LOCALES: { code: Locale; label: string; flag: string }[] = [];

  const dispatch = createEventDispatcher();

  const INFO_TYPES: { id: InfoType; label: string; icon: string; color: string }[] = [
    { id: 'full_profile', label: 'Full Profile', icon: '⬡', color: 'var(--neon-cyan)' },
    { id: 'person', label: 'Person Identity', icon: '👤', color: '186 100% 60%' },
    { id: 'network', label: 'Network / IP', icon: '🌐', color: '116 100% 53%' },
    { id: 'location', label: 'Location', icon: '📍', color: '45 100% 60%' },
    { id: 'credit_card', label: 'Credit Card', icon: '💳', color: '326 100% 60%' },
    { id: 'company', label: 'Company', icon: '🏢', color: '200 80% 60%' },
    { id: 'vehicle', label: 'Vehicle', icon: '🚗', color: '280 80% 70%' },
    { id: 'cryptocurrency', label: 'Cryptocurrency', icon: '₿', color: '38 100% 60%' },
    { id: 'internet', label: 'Digital Identity', icon: '💻', color: '160 80% 60%' }
  ];

  function toggleType(type: InfoType) {
    if (type === 'full_profile') {
      config.types = ['full_profile'];
      return;
    }
    // Remove full_profile if selecting individual
    config.types = config.types.filter(t => t !== 'full_profile');

    if (config.types.includes(type)) {
      config.types = config.types.filter(t => t !== type);
      if (config.types.length === 0) config.types = ['full_profile'];
    } else {
      config.types = [...config.types, type];
    }
  }

  function isSelected(type: InfoType): boolean {
    return config.types.includes(type);
  }

  let showAdvanced = false;
</script>

<div class="flex flex-col gap-0 h-full">
  <!-- Header -->
  <div class="px-4 pt-4 pb-3 border-b" style="border-color: hsl(var(--border));">
    <h2 class="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase display">Generation Config</h2>
  </div>

  <div class="flex-1 overflow-y-auto p-4 space-y-5">
    <!-- Data types selection -->
    <div>
      <p class="text-xs text-muted-foreground mb-2 font-mono tracking-wider">DATA TYPES</p>
      <div class="space-y-1">
        {#each INFO_TYPES as type}
          {@const selected = isSelected(type.id)}
          <button
            class="w-full flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-all duration-150"
            style={selected
              ? `background: hsl(var(--neon-cyan)/0.1); border: 1px solid hsl(var(--neon-cyan)/0.4); color: hsl(var(--neon-cyan));`
              : `background: transparent; border: 1px solid transparent; color: hsl(var(--muted-foreground));`}
            on:click={() => toggleType(type.id)}
          >
            <span class="text-base leading-none w-5 text-center">{type.icon}</span>
            <span class="font-mono text-xs flex-1 text-left">{type.label}</span>
            {#if selected}
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            {/if}
          </button>
        {/each}
      </div>
    </div>

    <!-- Locale -->
    <div>
      <p class="text-xs text-muted-foreground mb-2 font-mono tracking-wider">LOCALE</p>
      <select
        class="w-full px-3 py-2 rounded text-sm font-mono border transition-all focus:outline-none focus:ring-1"
        style="background: hsl(var(--void-700)); border-color: hsl(var(--border)); color: hsl(var(--foreground));"
        bind:value={config.locale}
      >
        {#each LOCALES as locale}
          <option value={locale.code}>{locale.flag} {locale.label}</option>
        {/each}
      </select>
    </div>

    <!-- Advanced toggle -->
    <div>
      <button
        class="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors font-mono"
        on:click={() => showAdvanced = !showAdvanced}
      >
        <svg class="w-3 h-3 transition-transform" class:rotate-90={showAdvanced} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
        Advanced Options
      </button>

      {#if showAdvanced}
        <div class="mt-3 space-y-3 pl-4 border-l" style="border-color: hsl(var(--border));">
          <!-- Options toggles -->
          {#each [
            { key: 'includeRealIp', label: 'Real IP (ipify)', desc: 'Fetch your actual IP' },
            { key: 'includeQuote', label: 'Include Quote', desc: 'Quotable API' },
            { key: 'includeRandomUser', label: 'Random User API', desc: 'Augment person data' }
          ] as opt}
            <label class="flex items-start gap-3 cursor-pointer group">
              <div class="relative mt-0.5 shrink-0">
                <input
                  type="checkbox"
                  class="sr-only"
                  bind:checked={config[opt.key as keyof typeof config] as unknown as boolean}
                />
                <div class="w-9 h-5 rounded-full transition-colors duration-200 relative"
                     style={config[opt.key as keyof typeof config]
                       ? 'background: hsl(var(--neon-cyan)/0.3); border: 1px solid hsl(var(--neon-cyan));'
                       : 'background: hsl(var(--void-600)); border: 1px solid hsl(var(--border));'}>
                  <div class="absolute top-0.5 w-4 h-4 rounded-full transition-all duration-200"
                       style={`background: ${config[opt.key as keyof typeof config] ? 'hsl(var(--neon-cyan))' : 'hsl(var(--muted-foreground))'}; left: ${config[opt.key as keyof typeof config] ? '17px' : '1px'};`} />
                </div>
              </div>
              <div>
                <p class="text-xs font-mono">{opt.label}</p>
                <p class="text-[10px] text-muted-foreground">{opt.desc}</p>
              </div>
            </label>
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <!-- Generate button -->
  <div class="p-4 border-t" style="border-color: hsl(var(--border));">
    <button
      class="btn-generate w-full py-3 text-sm"
      disabled={generating}
      on:click={() => dispatch('generate')}
    >
      {#if generating}
        <span class="inline-flex items-center gap-2">
          <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 11-6.219-8.56"/>
          </svg>
          Synthesizing…
        </span>
      {:else}
        ⚡ Generate Identity
      {/if}
    </button>

    <p class="text-[10px] text-muted-foreground text-center mt-2 font-mono">
      {config.types.join(' + ')} · {config.locale}
    </p>
  </div>
</div>
