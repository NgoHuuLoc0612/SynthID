<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { NetworkInfo } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';

  export let network: NetworkInfo;
  export let expanded = true;
  const dispatch = createEventDispatcher();

  $: threatLevel = (() => {
    let score = 0;
    if (network.proxyDetected) score += 2;
    if (network.vpnDetected) score += 3;
    if (network.torDetected) score += 5;
    if (score === 0) return { label: 'CLEAN', color: '116 100% 53%' };
    if (score <= 2) return { label: 'LOW', color: '45 100% 60%' };
    if (score <= 4) return { label: 'MEDIUM', color: '30 100% 60%' };
    return { label: 'HIGH', color: '0 80% 60%' };
  })();
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(116 100% 53%/0.25);">
  <CardHeader icon="🌐" title="Network" subtitle="IP & Connection Info" color="116 100% 53%" {expanded} on:toggle={() => dispatch('toggle')} />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- Threat meter -->
      <div class="mb-3 p-2.5 rounded" style="background: hsl({threatLevel.color}/0.08); border: 1px solid hsl({threatLevel.color}/0.25);">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-mono text-muted-foreground">THREAT LEVEL</span>
          <span class="text-xs font-bold" style="color: hsl({threatLevel.color});">{threatLevel.label}</span>
        </div>
        <div class="mt-1.5 h-1 rounded-full" style="background: hsl(var(--void-600));">
          <div class="h-full rounded-full" style="
            width: {threatLevel.label === 'CLEAN' ? 5 : threatLevel.label === 'LOW' ? 30 : threatLevel.label === 'MEDIUM' ? 60 : 90}%;
            background: hsl({threatLevel.color});
            box-shadow: 0 0 6px hsl({threatLevel.color}/0.6);
          " />
        </div>
        <div class="flex gap-2 mt-1.5">
          {#if network.proxyDetected}
            <span class="tag-pill" style="font-size:9px; background: hsl(30 100% 60%/0.1); color: hsl(30 100% 60%); border-color: hsl(30 100% 60%/0.3);">PROXY</span>
          {/if}
          {#if network.vpnDetected}
            <span class="tag-pill" style="font-size:9px; background: hsl(45 100% 60%/0.1); color: hsl(45 100% 60%); border-color: hsl(45 100% 60%/0.3);">VPN</span>
          {/if}
          {#if network.torDetected}
            <span class="tag-pill" style="font-size:9px; background: hsl(0 80% 60%/0.1); color: hsl(0 80% 60%); border-color: hsl(0 80% 60%/0.3);">TOR</span>
          {/if}
          {#if !network.proxyDetected && !network.vpnDetected && !network.torDetected}
            <span class="tag-pill" style="font-size:9px;">Direct Connection</span>
          {/if}
        </div>
      </div>

      <!-- Speed meters -->
      <div class="grid grid-cols-3 gap-2 mb-3">
        {#each [
          { label: '↓ Down', val: network.downloadSpeed, unit: 'Mbps', color: '116 100% 53%' },
          { label: '↑ Up', val: network.uploadSpeed, unit: 'Mbps', color: '186 100% 50%' },
          { label: '⏱ Ping', val: network.ping, unit: 'ms', color: network.ping < 20 ? '116 100% 53%' : network.ping < 50 ? '45 100% 60%' : '0 80% 60%' }
        ] as meter}
          <div class="p-2 rounded text-center" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
            <p class="text-[9px] text-muted-foreground font-mono">{meter.label}</p>
            <p class="text-sm font-bold font-mono" style="color: hsl({meter.color});">{meter.val}</p>
            <p class="text-[9px] text-muted-foreground">{meter.unit}</p>
          </div>
        {/each}
      </div>

      <DataField label="IPv4" value={network.ip.v4} color="116 100% 53%" />
      {#if network.ip.v6}
        <DataField label="IPv6" value={network.ip.v6} />
      {/if}
      {#if network.realIp}
        <DataField label="Real IP" value={network.realIp} color="326 100% 60%" badge="LIVE" />
      {/if}
      <DataField label="MAC Address" value={network.mac} />
      <DataField label="Hostname" value={network.hostname} />
      <DataField label="ISP" value={network.isp} />
      {#if network.organization}
        <DataField label="Organization" value={network.organization} />
      {/if}
      <DataField label="ASN" value={network.asn} />
      <DataField label="Connection" value={network.connectionType} />
      <DataField label="Subnet" value={network.subnet} />
      <DataField label="Gateway" value={network.gateway} />

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">BROWSER / OS</p>
        <DataField label="Browser" value={`${network.browser} ${network.browserVersion}`} />
        <DataField label="OS" value={network.os} />
        <DataField label="Languages" value={network.languages.join(', ')} />
      </div>

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">SSL / TLS</p>
        <DataField label="TLS Version" value={network.ssl.version} color="116 100% 53%" />
        <DataField label="Cipher" value={network.ssl.cipher} />
        <DataField label="DNS Servers" value={network.dns.join(', ')} />
      </div>

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">OPEN PORTS</p>
        <div class="flex flex-wrap gap-1 mt-1">
          {#each network.ports as port}
            <span class="px-2 py-0.5 rounded text-[10px] font-mono" style="background: hsl(116 100% 53%/0.1); color: hsl(116 100% 53%); border: 1px solid hsl(116 100% 53%/0.2);">{port}</span>
          {/each}
        </div>
      </div>

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">USER AGENT</p>
        <p class="text-[10px] font-mono text-muted-foreground break-all leading-relaxed">{network.userAgent}</p>
      </div>
    </div>
  {/if}
</div>
