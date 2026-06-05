<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { Person } from '$lib/types';
  import DataField from './DataField.svelte';
  import CardHeader from './CardHeader.svelte';

  export let person: Person;
  export let expanded = true;

  const dispatch = createEventDispatcher();

  const BLOOD_COLORS: Record<string, string> = {
    'A+': '0 80% 60%', 'A-': '0 80% 60%', 'B+': '200 80% 60%', 'B-': '200 80% 60%',
    'AB+': '280 80% 70%', 'AB-': '280 80% 70%', 'O+': '116 80% 53%', 'O-': '116 80% 53%'
  };
</script>

<div class="card-void rounded-lg overflow-hidden h-fit" style="border-color: hsl(186 100% 50%/0.25);">
  <CardHeader
    icon="👤"
    title="Identity"
    subtitle="Personal Information"
    color="186 100% 60%"
    {expanded}
    on:toggle={() => dispatch('toggle')}
  />

  {#if expanded}
    <div class="p-4 space-y-1" transition:slide={{ duration: 200 }}>
      <!-- Avatar + name row -->
      <div class="flex items-center gap-3 mb-4 pb-3 border-b" style="border-color: hsl(var(--border));">
        <div class="relative shrink-0">
          <img
            src={person.randomUserAvatar ?? person.avatar}
            alt={person.fullName}
            class="w-12 h-12 rounded-lg object-cover"
            style="border: 1px solid hsl(186 100% 50%/0.4);"
            loading="lazy"
            on:error={(e) => { (e.currentTarget as HTMLImageElement).src = person.avatar; }}
          />
          <img
            src={`https://api.dicebear.com/7.x/identicon/svg?seed=${person.id}&size=48`}
            alt=""
            class="absolute -bottom-1 -right-1 w-5 h-5 rounded"
            loading="lazy"
          />
        </div>
        <div class="min-w-0">
          <p class="font-bold text-sm truncate">{person.prefix ? person.prefix + ' ' : ''}{person.fullName}{person.suffix ? ', ' + person.suffix : ''}</p>
          <p class="text-[10px] text-muted-foreground font-mono">{person.age} yrs · {person.gender} · {person.bloodType}</p>
          <div class="flex gap-1 mt-1">
            <span class="tag-pill" style="font-size: 9px;">{person.zodiacSign}</span>
            <span class="tag-pill" style="font-size: 9px; background: hsl(var(--neon-pink)/0.1); color: hsl(var(--neon-pink)); border-color: hsl(var(--neon-pink)/0.3);">{person.maritalStatus}</span>
          </div>
        </div>
      </div>

      <!-- Fields -->
      <DataField label="Full Name" value={person.fullName} />
      <DataField label="Date of Birth" value={person.dateOfBirth} />
      <DataField label="Age" value={`${person.age} years old`} />
      <DataField label="Gender" value={person.gender} />
      <DataField label="SSN" value={person.ssn} masked={true} color="326 100% 60%" />
      <DataField label="Passport" value={person.passport} color="45 100% 60%" />
      <DataField label="Driver License" value={person.driverLicense} />
      <DataField label="Blood Type" value={person.bloodType} color={BLOOD_COLORS[person.bloodType] ?? '0 80% 60%'} />
      <DataField label="Nationality" value={person.nationality} />
      <DataField label="Ethnicity" value={person.ethnicity} />
      {#if person.religion}
        <DataField label="Religion" value={person.religion} />
      {/if}
      <DataField label="Height" value={`${person.height.cm} cm / ${person.height.ft}`} />
      <DataField label="Weight" value={`${person.weight.kg} kg / ${person.weight.lbs} lbs`} />

      <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
        <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">CONTACT</p>
        <DataField label="Email" value={person.email} color="116 100% 53%" />
        {#if person.emailAlt}
          <DataField label="Email Alt" value={person.emailAlt} />
        {/if}
        <DataField label="Phone" value={person.phone} />
        <DataField label="Mobile" value={person.phoneMobile} />
      </div>

      {#if person.address}
        <div class="pt-2 border-t" style="border-color: hsl(var(--border));">
          <p class="text-[10px] text-muted-foreground mb-1 font-mono tracking-wider">ADDRESS</p>
          <DataField label="Street" value={`${person.address.streetNumber} ${person.address.street}${person.address.apartment ? ', ' + person.address.apartment : ''}`} />
          <DataField label="City / State" value={`${person.address.city}, ${person.address.stateCode} ${person.address.postalCode}`} />
          <DataField label="Country" value={`${person.address.country} (${person.address.countryCode})`} />
          {#if person.address.coordinates}
            <DataField label="Coordinates" value={`${person.address.coordinates.lat.toFixed(4)}, ${person.address.coordinates.lng.toFixed(4)}`} />
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</div>
