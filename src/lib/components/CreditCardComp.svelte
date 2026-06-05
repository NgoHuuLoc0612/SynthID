<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { CreditCard } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';
  import { copyToClipboard } from '$lib/stores';

  export let card: CreditCard;
  export let expanded = true;
  const dispatch = createEventDispatcher();

  let flipped = false;

  const CARD_GRADIENTS: Record<string, string> = {
    Visa:       'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
    Mastercard: 'linear-gradient(135deg, #1a0a00 0%, #3d0000 50%, #6b0000 100%)',
    Amex:       'linear-gradient(135deg, #002366 0%, #003fa3 50%, #004db3 100%)',
    Discover:   'linear-gradient(135deg, #2d1a00 0%, #6b3a00 50%, #c76b00 100%)',
    JCB:        'linear-gradient(135deg, #00261c 0%, #005f3c 50%, #009f6b 100%)',
    UnionPay:   'linear-gradient(135deg, #1a0020 0%, #4a0060 50%, #7b00a0 100%)',
    Maestro:    'linear-gradient(135deg, #001a33 0%, #003366 50%, #004d99 100%)',
    Diners:     'linear-gradient(135deg, #1a1a00 0%, #3d3d00 50%, #6b6b00 100%)'
  };

  const CARD_ACCENT: Record<string, string> = {
    Visa: '#4fc3f7', Mastercard: '#ff6b6b', Amex: '#64b5f6',
    Discover: '#ffb74d', JCB: '#81c784', UnionPay: '#ce93d8',
    Maestro: '#4fc3f7', Diners: '#fff176'
  };

  $: gradient = CARD_GRADIENTS[card.type] ?? CARD_GRADIENTS['Visa'];
  $: accent = CARD_ACCENT[card.type] ?? '#4fc3f7';
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(326 100% 60%/0.25);">
  <CardHeader icon="💳" title="Finance" subtitle="Credit Card & Banking" color="326 100% 60%" {expanded} on:toggle={() => dispatch('toggle')} />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- 3D Card Visual -->
      <div
        class="relative mx-auto cursor-pointer select-none"
        style="width: 100%; max-width: 340px; height: 195px; perspective: 1200px; margin-bottom: 16px;"
        on:click={() => flipped = !flipped}
        role="button"
        tabindex="0"
        on:keydown={(e) => e.key === 'Enter' && (flipped = !flipped)}
        title="Click to flip"
      >
        <div
          class="relative w-full h-full transition-transform duration-700"
          style="transform-style: preserve-3d; transform: {flipped ? 'rotateY(180deg)' : 'rotateY(0)'};"
        >
          <!-- Front -->
          <div
            class="absolute inset-0 rounded-xl overflow-hidden"
            style="backface-visibility: hidden; background: {gradient}; box-shadow: 0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1);"
          >
            <!-- Holographic shimmer -->
            <div class="absolute inset-0 opacity-20"
                 style="background: linear-gradient(135deg, transparent 25%, rgba(255,255,255,0.1) 50%, transparent 75%); background-size: 200% 200%;" />

            <!-- Network lines pattern -->
            <svg class="absolute inset-0 w-full h-full opacity-5" viewBox="0 0 340 195" preserveAspectRatio="none">
              {#each Array(8) as _, i}
                <line x1={i * 50} y1="0" x2={i * 50 + 100} y2="195" stroke="white" stroke-width="0.5"/>
              {/each}
              {#each Array(5) as _, i}
                <circle cx={50 + i * 60} cy={30 + i * 30} r="40" stroke="white" stroke-width="0.5" fill="none"/>
              {/each}
            </svg>

            <!-- Card type logo -->
            <div class="absolute top-4 right-4 text-right">
              <span class="text-lg font-black" style="color: {accent}; text-shadow: 0 0 10px {accent}66;">{card.type.toUpperCase()}</span>
            </div>

            <!-- Chip -->
            <div class="absolute left-5 top-12">
              <div class="w-10 h-8 rounded" style="background: linear-gradient(135deg, #d4a843 0%, #f5d478 40%, #c8902a 100%); box-shadow: inset 0 1px 2px rgba(0,0,0,0.3);">
                <div class="grid grid-cols-3 gap-px p-1 h-full">
                  {#each Array(6) as _}
                    <div class="rounded-sm" style="background: rgba(0,0,0,0.2);" />
                  {/each}
                </div>
              </div>
            </div>

            <!-- Contactless symbol -->
            <div class="absolute right-5 top-14 opacity-60">
              <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="white" stroke-width="1.5">
                <path d="M5 12.55a11 11 0 0114.08 0"/>
                <path d="M1.42 9a16 16 0 0121.16 0"/>
                <path d="M8.53 16.11a6 6 0 016.95 0"/>
                <line x1="12" y1="20" x2="12.01" y2="20"/>
              </svg>
            </div>

            <!-- Card Number -->
            <div class="absolute bottom-12 left-5 right-5">
              <button
                class="text-base font-mono tracking-[0.25em] text-white/90 hover:text-white transition-colors"
                on:click|stopPropagation={() => copyToClipboard(card.number, 'Card Number')}
                title="Click to copy"
              >
                {card.numberFormatted}
              </button>
            </div>

            <!-- Holder & Expiry -->
            <div class="absolute bottom-4 left-5 right-5 flex justify-between items-end">
              <div>
                <p class="text-[9px] text-white/50 font-mono uppercase tracking-widest">Card Holder</p>
                <p class="text-xs font-bold text-white/90 font-mono tracking-wider">{card.holderName.toUpperCase().slice(0, 22)}</p>
              </div>
              <div class="text-right">
                <p class="text-[9px] text-white/50 font-mono uppercase tracking-widest">Expires</p>
                <p class="text-xs font-bold text-white/90 font-mono">{card.expiryFormatted}</p>
              </div>
            </div>
          </div>

          <!-- Back -->
          <div
            class="absolute inset-0 rounded-xl overflow-hidden"
            style="backface-visibility: hidden; transform: rotateY(180deg); background: {gradient};"
          >
            <!-- Magnetic stripe -->
            <div class="absolute top-8 left-0 right-0 h-10" style="background: #1a1a1a;" />

            <!-- Signature strip & CVV -->
            <div class="absolute top-24 left-5 right-5">
              <div class="flex items-center gap-2">
                <div class="flex-1 h-8 rounded-sm flex items-center px-3" style="background: repeating-linear-gradient(45deg, #f0f0e0 0px, #f0f0e0 3px, #e0e0d0 3px, #e0e0d0 6px);">
                  <span class="text-xs font-mono italic text-gray-600">{card.holderName}</span>
                </div>
                <div class="w-14 h-8 rounded-sm flex items-center justify-center" style="background: white;">
                  <span class="text-sm font-bold font-mono text-gray-900">{card.cvv}</span>
                </div>
              </div>
              <p class="text-[9px] text-white/40 font-mono mt-1 text-right">CVV / CVC2</p>
            </div>

            <!-- Bank info -->
            <div class="absolute bottom-4 left-5 right-5">
              <p class="text-xs text-white/60 font-mono">{card.issuerBank}</p>
              <p class="text-[10px] text-white/40 font-mono">{card.issuerCountry}</p>
            </div>
          </div>
        </div>

        <!-- Flip hint -->
        <div class="absolute -bottom-5 left-0 right-0 flex justify-center">
          <span class="text-[10px] text-muted-foreground font-mono">click to flip</span>
        </div>
      </div>

      <div class="mt-8 space-y-1">
        <DataField label="Card Type" value={card.type} color="326 100% 60%" />
        <DataField label="Card Number" value={card.numberFormatted} masked={true} color="326 100% 60%" />
        <DataField label="CVV" value={card.cvv} masked={true} />
        <DataField label="Expiry" value={card.expiryFormatted} />
        <DataField label="Card Holder" value={card.holderName} />
        <DataField label="Issuer Bank" value={card.issuerBank} />
        <DataField label="Issuer Country" value={card.issuerCountry} />
        <DataField label="Issued Date" value={card.issuedDate} />
        <DataField label="Credit Limit" value={`$${card.creditLimit.toLocaleString()}`} color="116 100% 53%" />

        <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
          <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">BANKING</p>
          <DataField label="SWIFT / BIC" value={card.swift} />
          <DataField label="IBAN" value={card.iban} masked={true} />
        </div>

        <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
          <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">BILLING ADDRESS</p>
          <DataField label="Street" value={`${card.billingAddress.streetNumber} ${card.billingAddress.street}`} />
          <DataField label="City" value={`${card.billingAddress.city}, ${card.billingAddress.stateCode}`} />
          <DataField label="Postal" value={card.billingAddress.postalCode} />
          <DataField label="Country" value={card.billingAddress.country} />
        </div>
      </div>
    </div>
  {/if}
</div>
