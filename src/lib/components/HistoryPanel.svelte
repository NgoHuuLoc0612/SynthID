<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import { historyPanelOpen } from '$lib/stores';

  export let entries: unknown[] = [];
  export let loading = false;

  const dispatch = createEventDispatcher();

  let searchQuery = '';
  let filterType = 'all';

  type Entry = {
    id: string;
    infoType: string;
    locale: string;
    isFavorited: boolean;
    createdAt: string;
    data: {
      person?: { fullName?: string; avatar?: string; email?: string };
      id?: string;
    };
  };

  $: typedEntries = entries as Entry[];

  $: filtered = typedEntries.filter(e => {
    const matchesType = filterType === 'all' || e.infoType === filterType;
    const matchesSearch = !searchQuery || (
      e.data?.person?.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.data?.person?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.id.includes(searchQuery)
    );
    return matchesType && matchesSearch;
  });

  async function toggleFavorite(id: string, current: boolean) {
    await fetch('/api/history', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isFavorited: !current })
    });
    dispatch('refresh');
  }

  async function deleteEntry(id: string) {
    await fetch('/api/history', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    dispatch('refresh');
  }

  async function clearAll() {
    if (!confirm('Clear all history? This cannot be undone.')) return;
    await fetch('/api/history?all=true', { method: 'DELETE' });
    dispatch('refresh');
  }

  function formatTime(dateStr: string): string {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
  }

  const TYPE_ICONS: Record<string, string> = {
    full_profile: '⬡', person: '👤', network: '🌐', location: '📍',
    credit_card: '💳', company: '🏢', vehicle: '🚗', cryptocurrency: '₿', internet: '💻'
  };
</script>

<div class="flex flex-col h-full">
  <!-- Header -->
  <div class="flex items-center justify-between px-4 py-3 border-b" style="border-color: hsl(var(--border));">
    <h2 class="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase display">History</h2>
    <div class="flex items-center gap-2">
      {#if typedEntries.length > 0}
        <button
          class="text-[10px] font-mono text-muted-foreground hover:text-red-400 transition-colors"
          on:click={clearAll}
        >
          Clear All
        </button>
      {/if}
      <button
        class="p-1 rounded hover:bg-[hsl(var(--void-600))] transition-colors"
        on:click={() => historyPanelOpen.set(false)}
        aria-label="Close history"
      >
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
  </div>

  <!-- Search -->
  <div class="p-3 border-b" style="border-color: hsl(var(--border));">
    <div class="relative">
      <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
      <input
        type="search"
        placeholder="Search history…"
        class="w-full pl-8 pr-3 py-1.5 rounded text-xs font-mono focus:outline-none focus:ring-1"
        style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border)); color: hsl(var(--foreground));"
        bind:value={searchQuery}
      />
    </div>
  </div>

  <!-- Entries list -->
  <div class="flex-1 overflow-y-auto">
    {#if loading}
      <div class="flex flex-col gap-2 p-3">
        {#each Array(5) as _}
          <div class="h-16 skeleton rounded-lg" />
        {/each}
      </div>
    {:else if filtered.length === 0}
      <div class="flex flex-col items-center justify-center h-full text-center p-6">
        <div class="w-10 h-10 rounded-full flex items-center justify-center mb-3" style="background: hsl(var(--void-600));">
          <svg class="w-5 h-5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 3h18v18H3z" opacity="0.2" fill="currentColor"/>
            <path d="M3 9h18M9 21V9"/>
          </svg>
        </div>
        <p class="text-xs text-muted-foreground font-mono">
          {searchQuery ? 'No matching entries' : 'No history yet'}
        </p>
      </div>
    {:else}
      <div class="p-2 space-y-1">
        {#each filtered as entry (entry.id)}
          <div
            class="group relative flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all"
            style="background: hsl(var(--void-800)); border: 1px solid hsl(var(--border));"
            on:click={() => dispatch('select', entry)}
            on:mouseenter={(e) => e.currentTarget.style.borderColor = 'hsl(var(--neon-cyan)/0.3)'}
            on:mouseleave={(e) => e.currentTarget.style.borderColor = 'hsl(var(--border))'}
            role="button"
            tabindex="0"
            on:keydown={(e) => e.key === 'Enter' && dispatch('select', entry)}
          >
            <!-- Avatar -->
            <div class="w-9 h-9 rounded-lg overflow-hidden shrink-0" style="border: 1px solid hsl(var(--border));">
              {#if entry.data?.person?.avatar}
                <img
                  src={entry.data.person.avatar}
                  alt=""
                  class="w-full h-full object-cover"
                  loading="lazy"
                />
              {:else}
                <div class="w-full h-full flex items-center justify-center text-lg" style="background: hsl(var(--void-600));">
                  {TYPE_ICONS[entry.infoType] ?? '⬡'}
                </div>
              {/if}
            </div>

            <!-- Info -->
            <div class="flex-1 min-w-0">
              <p class="text-xs font-mono font-semibold truncate">
                {entry.data?.person?.fullName ?? entry.id.slice(0, 16) + '…'}
              </p>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="text-[9px]">{TYPE_ICONS[entry.infoType] ?? '⬡'}</span>
                <span class="text-[9px] text-muted-foreground font-mono">{entry.infoType}</span>
                <span class="text-[9px] text-muted-foreground">·</span>
                <span class="text-[9px] text-muted-foreground font-mono">{entry.locale}</span>
              </div>
              <p class="text-[9px] text-muted-foreground font-mono mt-0.5">{formatTime(entry.createdAt)}</p>
            </div>

            <!-- Actions (shown on hover) -->
            <div class="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <button
                class="p-1 rounded transition-colors"
                style="color: {entry.isFavorited ? 'hsl(45 100% 60%)' : 'hsl(var(--muted-foreground))'};"
                on:click|stopPropagation={() => toggleFavorite(entry.id, entry.isFavorited)}
                title={entry.isFavorited ? 'Unfavorite' : 'Favorite'}
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill={entry.isFavorited ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
              </button>
              <button
                class="p-1 rounded transition-colors text-muted-foreground hover:text-red-400"
                on:click|stopPropagation={() => deleteEntry(entry.id)}
                title="Delete"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                </svg>
              </button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Footer count -->
  <div class="px-4 py-2 border-t text-center" style="border-color: hsl(var(--border));">
    <p class="text-[10px] text-muted-foreground font-mono">
      {filtered.length} of {typedEntries.length} entries
    </p>
  </div>
</div>
