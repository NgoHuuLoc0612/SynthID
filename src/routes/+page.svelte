<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fade, fly, slide } from 'svelte/transition';
  import { cubicOut, elasticOut } from 'svelte/easing';
  import { createQuery, createMutation, useQueryClient } from '@tanstack/svelte-query';
  import type { FullProfile, InfoType, Locale, GenerationConfig } from '$lib/types';
  import {
    activeProfile, isGenerating, generationProgress, generationError,
    generationConfig, sidebarOpen, historyPanelOpen, settingsPanelOpen,
    activeTab, setProfile, copyToClipboard, sessionId, stats, history
  } from '$lib/stores';

  // Components
  import PersonCard from '$lib/components/PersonCard.svelte';
  import NetworkCard from '$lib/components/NetworkCard.svelte';
  import LocationCard from '$lib/components/LocationCard.svelte';
  import CreditCardComp from '$lib/components/CreditCardComp.svelte';
  import CompanyCard from '$lib/components/CompanyCard.svelte';
  import VehicleCard from '$lib/components/VehicleCard.svelte';
  import CryptoCard from '$lib/components/CryptoCard.svelte';
  import InternetCard from '$lib/components/InternetCard.svelte';
  import QuoteCard from '$lib/components/QuoteCard.svelte';
  import StatsPanel from '$lib/components/StatsPanel.svelte';
  import HistoryPanel from '$lib/components/HistoryPanel.svelte';
  import GenerateControls from '$lib/components/GenerateControls.svelte';
  import DataField from '$lib/components/DataField.svelte';

  const qc = useQueryClient();

  // Worker ref
  let worker: Worker | null = null;
  let autoRefreshTimer: ReturnType<typeof setInterval> | null = null;

  // Generation config
  let config = {
    types: ['full_profile'] as InfoType[],
    locale: 'en_US' as Locale,
    count: 1,
    includeRealIp: true,
    includeQuote: true,
    includeRandomUser: true
  };

  // Active section expansion
  let expandedSections = new Set<string>(['person', 'network', 'location', 'credit_card', 'company', 'vehicle', 'crypto', 'internet']);
  let showRaw = false;
  let autoRefreshEnabled = false;
  let autoRefreshInterval = 30;

  // ── Stats Query ────────────────────────────────────────────────────────────
  const statsQuery = createQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const r = await fetch('/api/history/stats');
      if (!r.ok) throw new Error('Failed to fetch stats');
      const data = await r.json() as { data: unknown };
      return data.data;
    },
    staleTime: 1000 * 60,
    refetchInterval: 1000 * 60
  });

  // ── History Query ──────────────────────────────────────────────────────────
  const historyQuery = createQuery({
    queryKey: ['history'],
    queryFn: async () => {
      const r = await fetch('/api/history?limit=20');
      if (!r.ok) throw new Error('Failed to fetch history');
      const data = await r.json() as { data: unknown[] };
      return data.data;
    },
    staleTime: 1000 * 30
  });

  // ── Generate Mutation ──────────────────────────────────────────────────────
  const generateMutation = createMutation({
    mutationFn: async (cfg: typeof config) => {
      isGenerating.set(true);
      generationProgress.set(0);
      generationError.set(null);

      // Use Web Worker if available for client-side generation
      if (worker) {
        return new Promise<FullProfile>((resolve, reject) => {
          const id = Math.random().toString(36).slice(2);
          const handler = (e: MessageEvent<{ id: string; type: string; data?: unknown; error?: string; progress?: number }>) => {
            if (e.data.id !== id) return;
            if (e.data.type === 'progress') {
              generationProgress.set(e.data.progress ?? 0);
            } else if (e.data.type === 'result') {
              worker?.removeEventListener('message', handler);
              const result = Array.isArray(e.data.data) ? e.data.data[0] : e.data.data;
              resolve(result as FullProfile);
            } else if (e.data.type === 'error') {
              worker?.removeEventListener('message', handler);
              reject(new Error(e.data.error));
            }
          };
          worker.addEventListener('message', handler);
          worker.postMessage({ id, type: 'generate', payload: { types: cfg.types, locale: cfg.locale, count: 1 } });
        });
      }

      // Fallback to server
      const r = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg)
      });

      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: r.statusText })) as { error?: string };
        throw new Error(err.error ?? 'Generation failed');
      }

      const data = await r.json() as { data: FullProfile };
      generationProgress.set(100);
      return data.data;
    },
    onSuccess: (profile: FullProfile) => {
      setProfile(profile);
      qc.invalidateQueries({ queryKey: ['history'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err: Error) => {
      generationError.set(err.message);
    },
    onSettled: () => {
      isGenerating.set(false);
    }
  });

  async function generate() {
    $generateMutation.mutate(config);
  }

  function toggleSection(id: string) {
    if (expandedSections.has(id)) {
      expandedSections.delete(id);
    } else {
      expandedSections.add(id);
    }
    expandedSections = expandedSections;
  }

  function setAutoRefresh(enabled: boolean) {
    autoRefreshEnabled = enabled;
    if (autoRefreshTimer) clearInterval(autoRefreshTimer);
    if (enabled) {
      autoRefreshTimer = setInterval(generate, autoRefreshInterval * 1000);
    }
  }

  onMount(async () => {
    // Initialize Web Worker
    try {
      const WorkerClass = (await import('$lib/workers/fakeDataWorker?worker')).default;
      worker = new WorkerClass();
    } catch (e) {
      console.warn('Web Worker not available, using server fallback');
    }

    // Auto-generate on mount
    generate();
  });

  onDestroy(() => {
    worker?.terminate();
    if (autoRefreshTimer) clearInterval(autoRefreshTimer);
  });

  $: profile = $activeProfile;
  $: generating = $isGenerating;
  $: progress = $generationProgress;
  $: genError = $generationError;

  // Tab definitions
  const TABS: { id: InfoType | 'all'; label: string; icon: string; color: string }[] = [
    { id: 'all', label: 'All', icon: '⬡', color: 'var(--neon-cyan)' },
    { id: 'person', label: 'Identity', icon: '👤', color: '186 100% 60%' },
    { id: 'network', label: 'Network', icon: '🌐', color: '116 100% 53%' },
    { id: 'location', label: 'Location', icon: '📍', color: '45 100% 60%' },
    { id: 'credit_card', label: 'Finance', icon: '💳', color: '326 100% 60%' },
    { id: 'company', label: 'Company', icon: '🏢', color: '200 80% 60%' },
    { id: 'vehicle', label: 'Vehicle', icon: '🚗', color: '280 80% 70%' },
    { id: 'cryptocurrency', label: 'Crypto', icon: '₿', color: '38 100% 60%' },
    { id: 'internet', label: 'Digital', icon: '💻', color: '160 80% 60%' }
  ];

  const LOCALES: { code: Locale; label: string; flag: string }[] = [
    { code: 'en_US', label: 'English (US)', flag: '🇺🇸' },
    { code: 'en_GB', label: 'English (UK)', flag: '🇬🇧' },
    { code: 'de_DE', label: 'German', flag: '🇩🇪' },
    { code: 'fr_FR', label: 'French', flag: '🇫🇷' },
    { code: 'ja_JP', label: 'Japanese', flag: '🇯🇵' },
    { code: 'zh_CN', label: 'Chinese', flag: '🇨🇳' },
    { code: 'pt_BR', label: 'Portuguese (BR)', flag: '🇧🇷' },
    { code: 'es_ES', label: 'Spanish', flag: '🇪🇸' },
    { code: 'ru_RU', label: 'Russian', flag: '🇷🇺' },
    { code: 'ko_KR', label: 'Korean', flag: '🇰🇷' },
    { code: 'ar_SA', label: 'Arabic', flag: '🇸🇦' },
    { code: 'vi_VN', label: 'Vietnamese', flag: '🇻🇳' }
  ];

  function exportJSON() {
    if (!profile) return;
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fake-identity-${profile.id?.slice(0, 8) ?? 'export'}.json`;
    a.click();
  }

  function copyAllJSON() {
    if (!profile) return;
    copyToClipboard(JSON.stringify(profile, null, 2), 'Full Profile JSON');
  }
</script>

<svelte:head>
  <title>SYNTHID — Fake Information Generator</title>
</svelte:head>

<div class="min-h-screen flex flex-col">
  <!-- ── Header ─────────────────────────────────────────────────────────── -->
  <header class="sticky top-0 z-40 border-b" style="background: hsl(var(--void-900)/0.85); backdrop-filter: blur(12px); border-color: hsl(var(--border));">
    <div class="flex items-center justify-between px-4 py-3 max-w-[1600px] mx-auto">
      <!-- Logo -->
      <div class="flex items-center gap-3">
        <button
          class="p-1.5 rounded hover:bg-[hsl(var(--void-600))] transition-colors md:hidden"
          on:click={() => $sidebarOpen = !$sidebarOpen}
          aria-label="Toggle sidebar"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded flex items-center justify-center" style="background: hsl(var(--neon-cyan)); box-shadow: 0 0 12px hsl(var(--neon-cyan)/0.6);">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="hsl(var(--void-900))" stroke-width="2.5">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </div>
          <div>
            <h1 class="text-base font-black tracking-[0.2em] leading-none display" style="color: hsl(var(--neon-cyan)); text-shadow: 0 0 15px hsl(var(--neon-cyan)/0.5);">SYNTHID</h1>
            <p class="text-[9px] tracking-[0.3em] text-muted-foreground leading-none mt-0.5 font-mono">IDENTITY SYNTHESIZER v2.4.1</p>
          </div>
        </div>
      </div>

      <!-- Center tabs (desktop) -->
      <nav class="hidden lg:flex items-center gap-1" role="tablist">
        {#each TABS as tab}
          <button
            role="tab"
            aria-selected={$activeTab === tab.id}
            class="px-3 py-1.5 rounded text-xs font-mono font-medium transition-all duration-200 whitespace-nowrap"
            class:text-muted-foreground={$activeTab !== tab.id}
            style={$activeTab === tab.id
              ? `background: hsl(var(--neon-cyan)/0.1); color: hsl(var(--neon-cyan)); box-shadow: 0 0 10px hsl(var(--neon-cyan)/0.2);`
              : ''}
            on:click={() => activeTab.set(tab.id)}
          >
            <span class="mr-1">{tab.icon}</span>{tab.label}
          </button>
        {/each}
      </nav>

      <!-- Actions -->
      <div class="flex items-center gap-2">
        {#if profile}
          <button
            class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono border transition-all hover:border-[hsl(var(--neon-cyan))] hover:text-[hsl(var(--neon-cyan))]"
            style="border-color: hsl(var(--border));"
            on:click={copyAllJSON}
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
            </svg>
            Copy JSON
          </button>
          <button
            class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono border transition-all hover:border-[hsl(var(--neon-green))] hover:text-[hsl(var(--neon-green))]"
            style="border-color: hsl(var(--border));"
            on:click={exportJSON}
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Export
          </button>
        {/if}

        <button
          class="p-2 rounded transition-colors hover:bg-[hsl(var(--void-600))]"
          on:click={() => historyPanelOpen.update(v => !v)}
          title="History"
          aria-label="Toggle history"
        >
          <svg class="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 3h18v18H3z" opacity="0.2" fill="currentColor"/>
            <path d="M3 9h18M9 21V9"/>
          </svg>
        </button>

        <button
          class="p-2 rounded transition-colors hover:bg-[hsl(var(--void-600))]"
          on:click={() => settingsPanelOpen.update(v => !v)}
          title="Settings"
          aria-label="Toggle settings"
        >
          <svg class="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Progress bar -->
    {#if generating}
      <div class="h-0.5 w-full" style="background: hsl(var(--void-700));">
        <div
          class="h-full transition-all duration-300"
          style="width: {progress}%; background: linear-gradient(90deg, hsl(var(--neon-cyan)), hsl(var(--neon-pink))); box-shadow: 0 0 8px hsl(var(--neon-cyan)/0.6);"
        />
      </div>
    {/if}
  </header>

  <!-- ── Main Layout ─────────────────────────────────────────────────────── -->
  <div class="flex flex-1 max-w-[1600px] mx-auto w-full gap-0">
    <!-- ── Sidebar ──────────────────────────────────────────────────────── -->
    {#if $sidebarOpen || true}
      <aside class="w-72 shrink-0 border-r flex flex-col sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto"
             style="border-color: hsl(var(--border)); background: hsl(var(--void-900)/0.5);"
             in:slide={{ axis: 'x', duration: 200 }}>
        <!-- Generate Controls -->
        <GenerateControls
          bind:config
          {generating}
          on:generate={generate}
          {LOCALES}
        />

        <!-- Stats panel -->
        {#if $statsQuery.data}
          <div class="p-4 border-t" style="border-color: hsl(var(--border));">
            <StatsPanel data={$statsQuery.data} />
          </div>
        {/if}
      </aside>
    {/if}

    <!-- ── Content Area ─────────────────────────────────────────────────── -->
    <main class="flex-1 min-w-0 p-4 md:p-6 overflow-y-auto">
      {#if generating && !profile}
        <!-- Loading skeleton -->
        <div class="space-y-4" in:fade={{ duration: 200 }}>
          <div class="h-6 w-48 skeleton rounded" />
          <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {#each Array(6) as _, i}
              <div class="rounded-lg p-5 border h-48 skeleton" style="border-color: hsl(var(--border));" />
            {/each}
          </div>
        </div>

      {:else if genError}
        <div class="flex flex-col items-center justify-center py-16 text-center" in:fade>
          <div class="w-14 h-14 rounded-full flex items-center justify-center mb-4"
               style="background: hsl(0 62.8% 30.6% / 0.2); border: 1px solid hsl(0 62.8% 30.6% / 0.5);">
            <svg class="w-7 h-7 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <h3 class="text-lg font-semibold mb-1">Generation Failed</h3>
          <p class="text-sm text-muted-foreground mb-4">{genError}</p>
          <button class="btn-generate px-6 py-2 text-sm" on:click={generate}>Retry</button>
        </div>

      {:else if profile}
        <div in:fade={{ duration: 300, delay: 50 }}>
          <!-- Profile header -->
          <div class="flex items-start justify-between mb-6">
            <div class="flex items-center gap-4">
              {#if profile.person?.avatar}
                <div class="relative w-14 h-14 shrink-0">
                  <img
                    src={profile.person.randomUserAvatar ?? profile.person.avatar}
                    alt={profile.person.fullName}
                    class="w-full h-full rounded-lg object-cover"
                    style="border: 2px solid hsl(var(--neon-cyan)/0.4);"
                    loading="lazy"
                    on:error={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      img.src = profile.person?.avatar ?? '';
                    }}
                  />
                  <div class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full" style="background: hsl(var(--neon-green)); border: 2px solid hsl(var(--void-900)); box-shadow: 0 0 6px hsl(var(--neon-green)/0.8);" />
                </div>
              {/if}
              <div>
                <h2 class="text-xl font-bold display" style="color: hsl(var(--foreground));">{profile.person?.fullName ?? 'Unknown Identity'}</h2>
                <p class="text-sm text-muted-foreground font-mono">
                  ID: <span style="color: hsl(var(--neon-cyan));">{profile.id?.slice(0, 20)}…</span>
                </p>
                <div class="flex items-center gap-2 mt-1">
                  <span class="tag-pill">{profile.locale}</span>
                  <span class="tag-pill">{new Date(profile.generatedAt ?? '').toLocaleTimeString()}</span>
                  {#if profile.quote}
                    <span class="tag-pill" style="background: hsl(45 100% 60%/0.1); color: hsl(45 100% 60%); border-color: hsl(45 100% 60%/0.3);">+quote</span>
                  {/if}
                </div>
              </div>
            </div>

            <div class="flex gap-2 shrink-0">
              <button
                class="px-3 py-1.5 text-xs font-mono rounded border transition-all"
                style="border-color: hsl(var(--border));"
                on:click={() => showRaw = !showRaw}
              >
                {showRaw ? 'Cards' : 'Raw JSON'}
              </button>
              <button
                class="btn-generate px-4 py-1.5 text-xs"
                on:click={generate}
                disabled={generating}
              >
                {generating ? 'Generating…' : '⟳ Regenerate'}
              </button>
            </div>
          </div>

          {#if showRaw}
            <!-- Raw JSON view -->
            <div class="rounded-lg border overflow-hidden" style="border-color: hsl(var(--border));">
              <div class="flex items-center justify-between px-4 py-2 border-b" style="background: hsl(var(--void-800)); border-color: hsl(var(--border));">
                <span class="text-xs font-mono text-muted-foreground">application/json</span>
                <button class="text-xs font-mono text-muted-foreground hover:text-foreground" on:click={copyAllJSON}>Copy</button>
              </div>
              <pre class="p-4 text-xs font-mono overflow-auto max-h-[70vh] text-[hsl(var(--neon-green))]" style="background: hsl(var(--void-900));">{JSON.stringify(profile, null, 2)}</pre>
            </div>

          {:else}
            <!-- Cards view -->
            <div class="space-y-4">
              <!-- Quote -->
              {#if profile.quote && ($activeTab === 'all')}
                <div in:fly={{ y: -10, duration: 300, delay: 0 }}>
                  <QuoteCard quote={profile.quote} />
                </div>
              {/if}

              <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                <!-- Person Card -->
                {#if profile.person && ($activeTab === 'all' || $activeTab === 'person')}
                  <div in:fly={{ y: 20, duration: 300, delay: 50 }} class="lg:col-span-1">
                    <PersonCard person={profile.person} expanded={expandedSections.has('person')} on:toggle={() => toggleSection('person')} />
                  </div>
                {/if}

                <!-- Network Card -->
                {#if profile.network && ($activeTab === 'all' || $activeTab === 'network')}
                  <div in:fly={{ y: 20, duration: 300, delay: 100 }}>
                    <NetworkCard network={profile.network} expanded={expandedSections.has('network')} on:toggle={() => toggleSection('network')} />
                  </div>
                {/if}

                <!-- Location Card -->
                {#if profile.location && ($activeTab === 'all' || $activeTab === 'location')}
                  <div in:fly={{ y: 20, duration: 300, delay: 150 }}>
                    <LocationCard location={profile.location} expanded={expandedSections.has('location')} on:toggle={() => toggleSection('location')} />
                  </div>
                {/if}

                <!-- Credit Card -->
                {#if profile.creditCard && ($activeTab === 'all' || $activeTab === 'credit_card')}
                  <div in:fly={{ y: 20, duration: 300, delay: 200 }}>
                    <CreditCardComp card={profile.creditCard} expanded={expandedSections.has('credit_card')} on:toggle={() => toggleSection('credit_card')} />
                  </div>
                {/if}

                <!-- Company Card -->
                {#if profile.company && ($activeTab === 'all' || $activeTab === 'company')}
                  <div in:fly={{ y: 20, duration: 300, delay: 250 }}>
                    <CompanyCard company={profile.company} expanded={expandedSections.has('company')} on:toggle={() => toggleSection('company')} />
                  </div>
                {/if}

                <!-- Vehicle Card -->
                {#if profile.vehicle && ($activeTab === 'all' || $activeTab === 'vehicle')}
                  <div in:fly={{ y: 20, duration: 300, delay: 300 }}>
                    <VehicleCard vehicle={profile.vehicle} expanded={expandedSections.has('vehicle')} on:toggle={() => toggleSection('vehicle')} />
                  </div>
                {/if}

                <!-- Crypto Card -->
                {#if profile.crypto && ($activeTab === 'all' || $activeTab === 'cryptocurrency')}
                  <div in:fly={{ y: 20, duration: 300, delay: 350 }}>
                    <CryptoCard crypto={profile.crypto} expanded={expandedSections.has('crypto')} on:toggle={() => toggleSection('crypto')} />
                  </div>
                {/if}

                <!-- Internet Card -->
                {#if profile.internet && ($activeTab === 'all' || $activeTab === 'internet')}
                  <div in:fly={{ y: 20, duration: 300, delay: 400 }}>
                    <InternetCard internet={profile.internet} expanded={expandedSections.has('internet')} on:toggle={() => toggleSection('internet')} />
                  </div>
                {/if}
              </div>
            </div>
          {/if}
        </div>

      {:else}
        <!-- Empty state -->
        <div class="flex flex-col items-center justify-center min-h-[60vh] text-center" in:fade>
          <div class="relative mb-8">
            <div class="w-24 h-24 rounded-2xl flex items-center justify-center"
                 style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--neon-cyan)/0.3); box-shadow: 0 0 40px hsl(var(--neon-cyan)/0.1);">
              <svg class="w-12 h-12" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--neon-cyan))" stroke-width="1.5" opacity="0.8">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <div class="absolute -inset-2 rounded-3xl opacity-20 animate-pulse-glow"
                 style="background: radial-gradient(circle, hsl(var(--neon-cyan)) 0%, transparent 70%);" />
          </div>

          <h2 class="text-2xl font-bold display mb-2" style="color: hsl(var(--neon-cyan));">
            Ready to Synthesize
          </h2>
          <p class="text-muted-foreground mb-8 max-w-sm text-sm">
            Configure your identity profile in the sidebar and click Generate to create comprehensive fake data.
          </p>
          <button class="btn-generate px-8 py-3" on:click={generate}>
            Initialize Synthesis
          </button>
        </div>
      {/if}
    </main>

    <!-- ── History Drawer ───────────────────────────────────────────────── -->
    {#if $historyPanelOpen}
      <aside
        class="w-80 shrink-0 border-l flex flex-col sticky top-[57px] h-[calc(100vh-57px)] overflow-hidden"
        style="border-color: hsl(var(--border)); background: hsl(var(--void-900)/0.8);"
        in:slide={{ axis: 'x', duration: 250 }}
        out:slide={{ axis: 'x', duration: 200 }}
      >
        <HistoryPanel
          entries={($historyQuery.data as unknown[]) ?? []}
          loading={$historyQuery.isLoading}
          on:select={(e) => {
            const entry = e.detail as { data: FullProfile };
            setProfile(entry.data);
            historyPanelOpen.set(false);
          }}
          on:refresh={() => qc.invalidateQueries({ queryKey: ['history'] })}
        />
      </aside>
    {/if}
  </div>
</div>
