<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { Stats } from '$lib/types';

  export let data: Stats;

  let chartContainer: HTMLDivElement;
  let chart: unknown = null;

  const LABEL_MAP: Record<string, string> = {
    full_profile: 'Full', person: 'ID', network: 'Net', location: 'Loc',
    credit_card: 'Card', company: 'Corp', vehicle: 'Car', cryptocurrency: 'Crypto', internet: 'Web'
  };

  async function initChart() {
    if (!chartContainer || !data.weeklyGenerated?.length) return;

    const echarts = await import('echarts');
    chart = echarts.init(chartContainer, null, { renderer: 'canvas' });

    const dates = data.weeklyGenerated.map(d => {
      const parts = d.date.split('-');
      return `${parts[1]}/${parts[2]}`;
    }).reverse();

    const counts = data.weeklyGenerated.map(d => d.count).reverse();

    (chart as ReturnType<typeof echarts.init>).setOption({
      backgroundColor: 'transparent',
      grid: { top: 10, right: 10, bottom: 20, left: 30 },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: 'hsl(240 3.7% 15.9%)' } },
        axisLabel: { color: 'hsl(240 5% 64.9%)', fontSize: 9, fontFamily: 'JetBrains Mono' },
        axisTick: { show: false }
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: 'hsl(240 3.7% 15.9%)', type: 'dashed' } },
        axisLabel: { color: 'hsl(240 5% 64.9%)', fontSize: 9, fontFamily: 'JetBrains Mono' },
        minInterval: 1
      },
      series: [{
        data: counts,
        type: 'bar',
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'hsl(186 100% 50%)' },
              { offset: 1, color: 'hsl(186 100% 50% / 0.3)' }
            ]
          },
          borderRadius: [3, 3, 0, 0]
        },
        emphasis: {
          itemStyle: { color: 'hsl(186 100% 70%)' }
        }
      }],
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'hsl(240 10% 5%)',
        borderColor: 'hsl(186 100% 50% / 0.3)',
        textStyle: { color: '#fff', fontSize: 11, fontFamily: 'JetBrains Mono' },
        formatter: (params: { name: string; value: number }[]) => `${params[0]?.name ?? ''}: ${params[0]?.value ?? 0}`
      }
    });
  }

  onMount(() => { initChart(); });

  onDestroy(() => {
    if (chart) {
      (chart as { dispose: () => void }).dispose();
    }
  });

  $: byTypeEntries = Object.entries(data.byType ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $: totalTypeCount = byTypeEntries.reduce((s, [, v]) => s + v, 0);
</script>

<div class="space-y-4">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <h3 class="text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase font-mono">Statistics</h3>
    <span class="tag-pill" style="font-size: 9px;">{data.totalGenerated.toLocaleString()} total</span>
  </div>

  <!-- Key metrics -->
  <div class="grid grid-cols-2 gap-2">
    {#each [
      { label: 'TODAY', val: data.todayGenerated, color: 'var(--neon-cyan)' },
      { label: 'CACHE HIT', val: `${Math.round(data.cacheHitRate * 100)}%`, color: '116 100% 53%' }
    ] as m}
      <div class="p-2 rounded text-center" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
        <p class="text-[9px] text-muted-foreground font-mono">{m.label}</p>
        <p class="text-base font-bold font-mono" style="color: hsl({m.color});">{m.val}</p>
      </div>
    {/each}
  </div>

  <!-- Weekly chart -->
  {#if data.weeklyGenerated?.length > 0}
    <div>
      <p class="text-[9px] text-muted-foreground font-mono mb-2">7-DAY ACTIVITY</p>
      <div bind:this={chartContainer} style="height: 80px; width: 100%;" />
    </div>
  {/if}

  <!-- By type breakdown -->
  {#if byTypeEntries.length > 0}
    <div>
      <p class="text-[9px] text-muted-foreground font-mono mb-2">BY TYPE</p>
      <div class="space-y-1.5">
        {#each byTypeEntries as [type, count]}
          {@const pct = totalTypeCount > 0 ? (count / totalTypeCount) * 100 : 0}
          <div>
            <div class="flex justify-between mb-0.5">
              <span class="text-[10px] font-mono">{LABEL_MAP[type] ?? type}</span>
              <span class="text-[10px] font-mono text-muted-foreground">{count}</span>
            </div>
            <div class="h-1 rounded-full overflow-hidden" style="background: hsl(var(--void-600));">
              <div class="h-full rounded-full" style="width: {pct}%; background: linear-gradient(90deg, hsl(var(--neon-cyan)), hsl(var(--neon-pink)));" />
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- API call counts -->
  <div>
    <p class="text-[9px] text-muted-foreground font-mono mb-2">API CALLS TODAY</p>
    <div class="space-y-1">
      {#each [
        { key: 'ipify', label: 'ipify', color: '186 100% 50%' },
        { key: 'quotable', label: 'Quotable', color: '45 100% 60%' },
        { key: 'randomUser', label: 'RandomUser', color: '116 100% 53%' },
        { key: 'nominatim', label: 'Nominatim', color: '280 80% 70%' },
        { key: 'geodb', label: 'GeoDB', color: '326 100% 60%' }
      ] as api}
        {@const count = data.apiCallsToday[api.key as keyof typeof data.apiCallsToday] ?? 0}
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-mono" style="color: hsl({api.color});">{api.label}</span>
          <span class="text-[10px] font-mono text-muted-foreground">{count}</span>
        </div>
      {/each}
    </div>
  </div>
</div>
