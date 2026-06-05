<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { Vehicle } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';

  export let vehicle: Vehicle;
  export let expanded = true;
  const dispatch = createEventDispatcher();

  const FUEL_COLORS: Record<string, string> = {
    Electric: '116 100% 53%', Hybrid: '160 80% 60%',
    Gasoline: '30 100% 60%', Diesel: '45 100% 60%', Hydrogen: '186 100% 50%'
  };

  $: fuelColor = FUEL_COLORS[vehicle.fuelType] ?? '45 100% 60%';
  $: mileagePercent = Math.min((vehicle.mileage / 200000) * 100, 100);
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(280 80% 70%/0.25);">
  <CardHeader icon="🚗" title="Vehicle" subtitle="Registration & Insurance" color="280 80% 70%" {expanded} on:toggle={() => dispatch('toggle')} />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- Vehicle header -->
      <div class="mb-4 pb-3 border-b" style="border-color: hsl(var(--border));">
        <div class="flex items-center justify-between mb-2">
          <div>
            <p class="font-bold text-sm">{vehicle.year} {vehicle.make} {vehicle.model}</p>
            <p class="text-[10px] text-muted-foreground font-mono">{vehicle.type} · {vehicle.color} · {vehicle.transmission}</p>
          </div>
          <div class="text-right">
            <div class="px-3 py-1 rounded font-bold text-xs font-mono" style="background: hsl({fuelColor}/0.15); color: hsl({fuelColor}); border: 1px solid hsl({fuelColor}/0.3);">
              {vehicle.fuelType}
            </div>
          </div>
        </div>

        <!-- Plate -->
        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded" style="background: hsl(var(--void-700)); border: 2px solid hsl(280 80% 70%/0.5);">
          <div class="w-2 h-5 rounded-sm" style="background: hsl(280 80% 70%);" />
          <span class="text-base font-black font-mono tracking-[0.2em]">{vehicle.plateNumber}</span>
          <span class="text-[9px] text-muted-foreground">{vehicle.plateState}</span>
        </div>
      </div>

      <!-- Mileage bar -->
      <div class="mb-3">
        <div class="flex justify-between mb-1">
          <span class="text-[10px] text-muted-foreground font-mono">ODOMETER</span>
          <span class="text-[10px] font-mono" style="color: hsl(280 80% 70%);">{vehicle.mileage.toLocaleString()} mi</span>
        </div>
        <div class="h-1.5 rounded-full overflow-hidden" style="background: hsl(var(--void-600));">
          <div class="h-full rounded-full" style="width: {mileagePercent}%; background: linear-gradient(90deg, hsl(116 100% 53%), hsl(45 100% 60%), hsl(0 80% 60%));" />
        </div>
        <div class="flex justify-between mt-0.5">
          <span class="text-[9px] text-muted-foreground">0</span>
          <span class="text-[9px] text-muted-foreground">200K</span>
        </div>
      </div>

      <DataField label="VIN" value={vehicle.vin} color="280 80% 70%" />
      <DataField label="Make" value={vehicle.make} />
      <DataField label="Model" value={vehicle.model} />
      <DataField label="Year" value={String(vehicle.year)} />
      <DataField label="Color" value={vehicle.color} />
      <DataField label="Type" value={vehicle.type} />
      <DataField label="Fuel Type" value={vehicle.fuelType} color={fuelColor} />
      <DataField label="Transmission" value={vehicle.transmission} />
      <DataField label="Mileage" value={`${vehicle.mileage.toLocaleString()} miles`} />
      <DataField label="Plate Number" value={vehicle.plateNumber} color="280 80% 70%" />
      <DataField label="Plate State" value={vehicle.plateState} />
      <DataField label="Registration Date" value={vehicle.registrationDate} />
      {#if vehicle.expirationDate}
        <DataField label="Expiration Date" value={vehicle.expirationDate} />
      {/if}

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">INSURANCE</p>
        <DataField label="Company" value={vehicle.insuranceCompany} color="116 100% 53%" />
        <DataField label="Policy #" value={vehicle.insurancePolicy} masked={true} />
      </div>

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <DataField label="Owner" value={vehicle.owner} />
      </div>
    </div>
  {/if}
</div>
