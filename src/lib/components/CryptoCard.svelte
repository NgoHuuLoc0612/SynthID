<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { Crypto } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';

  export let crypto: Crypto;
  export let expanded = true;
  const dispatch = createEventDispatcher();

  let showMnemonic = false;
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(38 100% 60%/0.25);">
  <CardHeader icon="₿" title="Cryptocurrency" subtitle="Wallets & Exchanges" color="38 100% 60%" {expanded} on:toggle={() => dispatch('toggle')} />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- BTC -->
      <div class="mb-3 p-3 rounded" style="background: hsl(38 100% 60%/0.06); border: 1px solid hsl(38 100% 60%/0.2);">
        <div class="flex items-center gap-2 mb-2">
          <div class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style="background: hsl(38 100% 60%); color: hsl(var(--void-900));">₿</div>
          <span class="text-xs font-bold font-mono" style="color: hsl(38 100% 60%);">Bitcoin</span>
          <span class="ml-auto text-xs font-mono" style="color: hsl(116 100% 53%);">{crypto.bitcoin.balance} BTC</span>
        </div>
        <DataField label="Address" value={crypto.bitcoin.address} color="38 100% 60%" />
        <DataField label="Private Key" value={crypto.bitcoin.privateKey} masked={true} />
        {#if crypto.bitcoin.network}
          <DataField label="Network" value={crypto.bitcoin.network} />
        {/if}
      </div>

      <!-- ETH -->
      <div class="mb-3 p-3 rounded" style="background: hsl(200 80% 60%/0.06); border: 1px solid hsl(200 80% 60%/0.2);">
        <div class="flex items-center gap-2 mb-2">
          <div class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style="background: hsl(200 80% 60%); color: hsl(var(--void-900));">Ξ</div>
          <span class="text-xs font-bold font-mono" style="color: hsl(200 80% 60%);">Ethereum</span>
          <span class="ml-auto text-xs font-mono" style="color: hsl(116 100% 53%);">{crypto.ethereum.balance} ETH</span>
        </div>
        <DataField label="Address" value={crypto.ethereum.address} color="200 80% 60%" />
        <DataField label="Private Key" value={crypto.ethereum.privateKey} masked={true} />
        {#if crypto.ethereum.network}
          <DataField label="Network" value={crypto.ethereum.network} />
        {/if}
      </div>

      <!-- Mnemonic -->
      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <div class="flex items-center justify-between mb-2">
          <p class="text-[10px] text-muted-foreground font-mono tracking-wider">SEED PHRASE (12 words)</p>
          <button
            class="text-[10px] font-mono transition-colors"
            style="color: hsl(38 100% 60%);"
            on:click={() => showMnemonic = !showMnemonic}
          >
            {showMnemonic ? 'Hide' : 'Reveal'}
          </button>
        </div>
        {#if showMnemonic}
          <div class="grid grid-cols-3 gap-1.5" transition:slide={{ duration: 150 }}>
            {#each crypto.wallet.mnemonic as word, i}
              <div class="flex items-center gap-1.5 px-2 py-1 rounded" style="background: hsl(var(--void-700)); border: 1px solid hsl(38 100% 60%/0.2);">
                <span class="text-[9px] text-muted-foreground w-3">{i + 1}.</span>
                <span class="text-[10px] font-mono" style="color: hsl(38 100% 60%);">{word}</span>
              </div>
            {/each}
          </div>
          <DataField label="Passphrase" value={crypto.wallet.passphrase} masked={true} />
          {#if crypto.wallet.derivationPath}
            <DataField label="Derivation Path" value={crypto.wallet.derivationPath} />
          {/if}
        {:else}
          <div class="h-16 rounded flex items-center justify-center" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
            <p class="text-xs text-muted-foreground font-mono">••••• ••••• ••••• ••••• ••••• •••••</p>
          </div>
        {/if}
      </div>

      <!-- Exchanges -->
      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-2 font-mono tracking-wider">EXCHANGE ACCOUNTS ({crypto.exchanges.length})</p>
        {#each crypto.exchanges as ex, i}
          <div class="mb-2 p-2 rounded" style="background: hsl(var(--void-700)); border: 1px solid hsl(var(--border));">
            <p class="text-xs font-bold font-mono mb-1" style="color: hsl(38 100% 60%);">{ex.name}</p>
            <DataField label="Username" value={ex.username} />
            <DataField label="Email" value={ex.email} />
            <DataField label="2FA Code" value={ex.twoFa} masked={true} />
            {#if ex.apiKey}
              <DataField label="API Key" value={ex.apiKey} masked={true} />
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>
