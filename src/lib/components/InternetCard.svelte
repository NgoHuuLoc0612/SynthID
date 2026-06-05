<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { InternetIdentity } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';

  export let internet: InternetIdentity;
  export let expanded = true;
  const dispatch = createEventDispatcher();

  const STRENGTH_META: Record<string, { label: string; color: string; pct: number }> = {
    'weak':        { label: 'WEAK',        color: '0 80% 60%',   pct: 20 },
    'fair':        { label: 'FAIR',        color: '30 100% 60%', pct: 50 },
    'strong':      { label: 'STRONG',      color: '116 100% 53%', pct: 75 },
    'very-strong': { label: 'VERY STRONG', color: '116 100% 53%', pct: 100 }
  };

  $: strength = STRENGTH_META[internet.passwordStrength] ?? STRENGTH_META['strong'];

  const SOCIAL_ICONS: Record<string, string> = {
    twitter: '𝕏', instagram: '📸', facebook: 'f', github: '⌥',
    linkedin: 'in', reddit: '🔴', discord: '💬'
  };
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(160 80% 60%/0.25);">
  <CardHeader icon="💻" title="Digital Identity" subtitle="Internet & Online Accounts" color="160 80% 60%" {expanded} on:toggle={() => dispatch('toggle')} />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- Account overview -->
      <div class="flex items-center gap-3 mb-4 pb-3 border-b" style="border-color: hsl(var(--border));">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold" style="background: hsl(160 80% 60%/0.15); border: 1px solid hsl(160 80% 60%/0.3); color: hsl(160 80% 60%);">
          {internet.username.charAt(0).toUpperCase()}
        </div>
        <div>
          <p class="font-bold text-sm font-mono" style="color: hsl(160 80% 60%);">@{internet.username}</p>
          <p class="text-[10px] text-muted-foreground font-mono">{internet.emailProvider}</p>
        </div>
      </div>

      <DataField label="Username" value={internet.username} color="160 80% 60%" />
      <DataField label="Password" value={internet.password} masked={true} />

      <!-- Password strength -->
      <div class="py-1">
        <div class="flex items-center justify-between mb-1">
          <span class="text-[10px] text-muted-foreground font-mono">PASSWORD STRENGTH</span>
          <span class="text-[10px] font-bold font-mono" style="color: hsl({strength.color});">{strength.label}</span>
        </div>
        <div class="h-1 rounded-full overflow-hidden" style="background: hsl(var(--void-600));">
          <div class="h-full rounded-full transition-all" style="width: {strength.pct}%; background: hsl({strength.color}); box-shadow: 0 0 4px hsl({strength.color}/0.6);" />
        </div>
      </div>

      <DataField label="Email" value={internet.email} color="160 80% 60%" />
      <DataField label="Domain" value={internet.domain} />
      <DataField label="Website" value={internet.website} />
      <DataField label="IPv4" value={internet.ipv4} />
      <DataField label="IPv6" value={internet.ipv6} />
      <DataField label="MAC Address" value={internet.macAddress} />
      <DataField label="Cookie ID" value={internet.cookieId} masked={true} />
      <DataField label="Google Analytics" value={internet.googleAnalyticsId} />

      <!-- Social accounts grid -->
      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-2 font-mono tracking-wider">SOCIAL ACCOUNTS</p>
        <div class="grid grid-cols-2 gap-1.5">
          {#each Object.entries(internet.socialAccounts) as [platform, handle]}
            <div class="flex items-center gap-2 px-2 py-1.5 rounded" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
              <span class="text-xs w-4 text-center shrink-0">{SOCIAL_ICONS[platform] ?? '→'}</span>
              <div class="min-w-0">
                <p class="text-[9px] text-muted-foreground capitalize">{platform}</p>
                <p class="text-[10px] font-mono truncate" style="color: hsl(160 80% 60%);">{handle}</p>
              </div>
            </div>
          {/each}
        </div>
      </div>

      <!-- API Keys -->
      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">API KEYS</p>
        <DataField label="AWS Key ID" value={internet.apiKeys.aws} masked={true} color="30 100% 60%" />
        <DataField label="Stripe Secret" value={internet.apiKeys.stripe} masked={true} color="280 80% 70%" />
        <DataField label="Twilio SID" value={internet.apiKeys.twilio} masked={true} color="0 80% 60%" />
      </div>

      <!-- SSH Key -->
      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">SSH KEY</p>
        <DataField label="Type" value={internet.sshKey.type} />
        <DataField label="Fingerprint" value={internet.sshKey.fingerprint} color="116 100% 53%" />
        <div class="mt-1">
          <p class="text-[9px] text-muted-foreground font-mono mb-1">PUBLIC KEY</p>
          <p class="text-[9px] font-mono text-muted-foreground break-all leading-relaxed p-2 rounded" style="background: hsl(var(--void-700));">{internet.sshKey.publicKey}</p>
        </div>
      </div>

      <!-- User agent -->
      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">USER AGENT</p>
        <p class="text-[9px] font-mono text-muted-foreground break-all leading-relaxed">{internet.userAgent}</p>
      </div>
    </div>
  {/if}
</div>
