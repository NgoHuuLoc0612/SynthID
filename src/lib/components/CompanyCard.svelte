<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { Company } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';

  export let company: Company;
  export let expanded = true;
  const dispatch = createEventDispatcher();

  let logoError = false;

  function formatRevenue(n: number): string {
    if (n >= 1e12) return `$${(n / 1e12).toFixed(1)}T`;
    if (n >= 1e9)  return `$${(n / 1e9).toFixed(1)}B`;
    if (n >= 1e6)  return `$${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3)  return `$${(n / 1e3).toFixed(0)}K`;
    return `$${n}`;
  }

  function formatEmployees(n: number): string {
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
    return String(n);
  }
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(200 80% 60%/0.25);">
  <CardHeader icon="🏢" title="Company" subtitle="Corporate Identity" color="200 80% 60%" {expanded} on:toggle={() => dispatch('toggle')} />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- Company header -->
      <div class="flex items-center gap-3 mb-4 pb-3 border-b" style="border-color: hsl(var(--border));">
        <div class="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 overflow-hidden"
             style="background: hsl(var(--void-600)); border: 1px solid hsl(200 80% 60%/0.3);">
          {#if !logoError}
            <img
              src={company.logoAlt}
              alt={company.name}
              class="w-full h-full object-contain p-1"
              loading="lazy"
              on:error={() => {
                logoError = true;
              }}
            />
          {:else}
            <img
              src={company.logo}
              alt={company.name}
              class="w-full h-full object-contain p-1"
              loading="lazy"
            />
          {/if}
        </div>
        <div class="min-w-0">
          <p class="font-bold text-sm truncate">{company.name}</p>
          <p class="text-[10px] text-muted-foreground font-mono">{company.type} · Founded {company.founded}</p>
          <div class="flex gap-1 mt-1 flex-wrap">
            <span class="tag-pill" style="font-size:9px;">{company.industry}</span>
            {#if company.ticker}
              <span class="tag-pill" style="font-size:9px; background: hsl(116 100% 53%/0.1); color: hsl(116 100% 53%); border-color: hsl(116 100% 53%/0.3);">{company.stockExchange}: {company.ticker}</span>
            {/if}
          </div>
        </div>
      </div>

      <!-- Key metrics -->
      <div class="grid grid-cols-3 gap-2 mb-3">
        {#each [
          { label: 'REVENUE', val: formatRevenue(company.revenue), color: '116 100% 53%' },
          { label: 'EMPLOYEES', val: formatEmployees(company.employees), color: '200 80% 60%' },
          { label: 'FOUNDED', val: String(company.founded), color: '45 100% 60%' }
        ] as m}
          <div class="p-2 rounded text-center" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
            <p class="text-[9px] text-muted-foreground font-mono">{m.label}</p>
            <p class="text-sm font-bold font-mono" style="color: hsl({m.color});">{m.val}</p>
          </div>
        {/each}
      </div>

      <DataField label="Legal Name" value={company.legalName} />
      <DataField label="Industry" value={company.industry} color="200 80% 60%" />
      <DataField label="Sector" value={company.sector} />
      <DataField label="Website" value={company.website} color="116 100% 53%" />
      <DataField label="Email" value={company.email} />
      <DataField label="Phone" value={company.phone} />
      <DataField label="CEO" value={company.ceo} />
      <DataField label="Description" value={company.description} />

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">REGISTRATION</p>
        <DataField label="EIN" value={company.ein} masked={true} />
        <DataField label="DUNS" value={company.duns} />
        <DataField label="NAICS Code" value={company.naicsCode} />
        {#if company.stockExchange}
          <DataField label="Exchange" value={company.stockExchange} />
        {/if}
      </div>

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">HEADQUARTERS</p>
        <DataField label="Address" value={`${company.headquarters.streetNumber} ${company.headquarters.street}`} />
        <DataField label="City" value={`${company.headquarters.city}, ${company.headquarters.stateCode}`} />
        <DataField label="Country" value={company.headquarters.country} />
      </div>

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">SOCIAL MEDIA</p>
        {#if company.socialMedia.twitter}
          <DataField label="Twitter" value={company.socialMedia.twitter} color="200 80% 60%" />
        {/if}
        {#if company.socialMedia.linkedin}
          <DataField label="LinkedIn" value={company.socialMedia.linkedin} />
        {/if}
        {#if company.socialMedia.facebook}
          <DataField label="Facebook" value={company.socialMedia.facebook} />
        {/if}
      </div>
    </div>
  {/if}
</div>
