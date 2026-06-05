<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { Location } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';

  export let location: Location;
  export let expanded = true;
  const dispatch = createEventDispatcher();

  $: mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${location.lng - 0.05},${location.lat - 0.05},${location.lng + 0.05},${location.lat + 0.05}&layer=mapnik&marker=${location.lat},${location.lng}`;
  $: mapLink = `https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}&zoom=12`;

  let showMap = false;
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(45 100% 60%/0.25);">
  <CardHeader icon="📍" title="Location" subtitle="Geographic Data" color="45 100% 60%" {expanded} on:toggle={() => dispatch('toggle')} />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- Mini stats -->
      <div class="grid grid-cols-2 gap-2 mb-3">
        <div class="p-2 rounded" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
          <p class="text-[9px] text-muted-foreground font-mono">POPULATION</p>
          <p class="text-sm font-bold font-mono" style="color: hsl(45 100% 60%);">
            {location.population ? (location.population >= 1000000 ? `${(location.population / 1000000).toFixed(1)}M` : `${(location.population / 1000).toFixed(0)}K`) : 'N/A'}
          </p>
        </div>
        <div class="p-2 rounded" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
          <p class="text-[9px] text-muted-foreground font-mono">ELEVATION</p>
          <p class="text-sm font-bold font-mono" style="color: hsl(116 100% 53%);">{location.elevation ?? 0}m</p>
        </div>
      </div>

      <DataField label="City" value={location.city} color="45 100% 60%" />
      <DataField label="Region / State" value={location.region} />
      <DataField label="Country" value={`${location.country} (${location.countryCode})`} />
      <DataField label="Continent" value={location.continent} />
      <DataField label="Postal Code" value={location.postalCode} />
      {#if location.areaCode}
        <DataField label="Area Code" value={location.areaCode} />
      {/if}
      <DataField label="Calling Code" value={location.callingCode} />
      <DataField label="Timezone" value={location.timezone} />
      <DataField label="Latitude" value={location.lat.toFixed(6)} />
      <DataField label="Longitude" value={location.lng.toFixed(6)} />
      {#if location.altitude !== undefined}
        <DataField label="Altitude" value={`${location.altitude}m`} />
      {/if}

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">CURRENCY</p>
        <DataField label="Code" value={location.currency.code} color="116 100% 53%" />
        <DataField label="Name" value={location.currency.name} />
        <DataField label="Symbol" value={location.currency.symbol} />
      </div>

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">LANGUAGE</p>
        <DataField label="Code" value={location.language.code} />
        <DataField label="Name" value={location.language.name} />
      </div>

      <!-- Map toggle -->
      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <button
          class="flex items-center gap-2 text-xs font-mono transition-colors w-full"
          style="color: hsl(45 100% 60%);"
          on:click={() => showMap = !showMap}
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/>
            <line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>
          </svg>
          {showMap ? 'Hide Map' : 'Show on Map'}
          <svg class="w-3 h-3 ml-auto transition-transform" class:rotate-180={showMap} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>

        {#if showMap}
          <div class="mt-2 rounded overflow-hidden relative" style="height: 200px; border: 1px solid hsl(45 100% 60%/0.3);" transition:slide={{ duration: 200 }}>
            <iframe
              src={mapEmbedUrl}
              title="Location Map"
              class="w-full h-full"
              style="filter: invert(90%) hue-rotate(180deg) saturate(0.7);"
              loading="lazy"
            />
            <a
              href={mapLink}
              target="_blank"
              rel="noopener noreferrer"
              class="absolute bottom-1 right-1 px-2 py-1 rounded text-[10px] font-mono"
              style="background: hsl(var(--void-800)/0.9); border: 1px solid hsl(45 100% 60%/0.4); color: hsl(45 100% 60%);"
            >
              Open in OSM ↗
            </a>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>
