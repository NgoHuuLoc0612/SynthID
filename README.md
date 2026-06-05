# SYNTHID — Identity Synthesizer v2.4.1

Fake identity & data generator. Runs Faker.js off-thread in a Web Worker, persists history to Supabase via Drizzle ORM, caches external API calls in Redis, and streams generation progress back to the UI.

---

## Stack

| Layer | Technology |
|---|---|
| Framework | SvelteKit 2 + TypeScript strict |
| Styling | TailwindCSS 3 |
| Data Fetching | TanStack Query v5 (Svelte Query) |
| Validation | Zod |
| Charts | ECharts 5 |
| Database | Supabase (PostgreSQL) + Drizzle ORM |
| Caching | Redis / Memurai |
| Generation | Faker.js v9 in Web Worker |
| Icons | @lucide/svelte |
| External APIs | ipify, Nominatim, Quotable, RandomUser, GeoDB Cities, DiceBear, Clearbit |

---

## Data Types

| Type | Description |
|---|---|
| Full Profile | All types combined |
| Person Identity | Name, DOB, SSN, passport, biometrics, avatar, address |
| Network / IP | IPv4/v6 (real via ipify), MAC, ISP, ASN, browser, OS, threat flags |
| Location | City (GeoDB), geocoding (Nominatim), currency, timezone, map link |
| Credit Card | Luhn-valid number, animated 3D flip, IBAN, SWIFT, billing address |
| Company | Logo (Clearbit + DiceBear fallback), financials, registration, socials |
| Vehicle | VIN, make/model, insurance, registration, plate |
| Cryptocurrency | BTC/ETH wallets, BIP39 mnemonic, exchange accounts |
| Digital Identity | Password + strength, social handles, API keys, SSH key |

---

## Locales

`en_US` `en_GB` `de_DE` `fr_FR` `ja_JP` `zh_CN` `pt_BR` `es_ES` `ru_RU` `ko_KR` `ar_SA` `vi_VN`

Each locale uses `new Faker({ locale: [locale, en, base] })` — all 249 ISO 3166-1 alpha-2 country codes are available regardless of locale.

---

## Prerequisites

- Node.js 20+
- Redis or [Memurai](https://www.memurai.com/) on `localhost:6379`
- Supabase project (free tier works)
- RapidAPI key for [GeoDB Cities](https://rapidapi.com/wirefreethought/api/geodb-cities)

---

## Setup

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
# Fill in: PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY,
#          SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL (session pooler),
#          REDIS_URL, RAPIDAPI_KEY

# 3. Push schema
npm run db:push

# 4. Run
npm run dev
```

Open http://localhost:5173

---

## Database

4 tables managed by Drizzle ORM:

| Table | Purpose |
|---|---|
| `generated_profiles` | Generation history per session |
| `api_cache` | External API response cache |
| `generation_stats` | Daily aggregated stats by type + locale |
| `saved_templates` | User-saved generation configs |

Use `npm run db:studio` to open Drizzle Studio at https://local.drizzle.studio.

---

## Caching

Redis TTLs per source:

| Source | TTL |
|---|---|
| ipify (public IP) | 1 hour |
| Quotable API | 15 minutes |
| GeoDB Cities | 24 hours |
| RandomUser API | 5 minutes |
| Nominatim geocoding | 30 minutes |

Rate limiting: 60 generations/minute per session via Redis sorted sets.

---

## Project Structure

```
src/
├── lib/
│   ├── server/
│   │   ├── db/               # Drizzle schema + client
│   │   ├── redis.ts          # Cache + rate limiting
│   │   └── supabase.ts       # Server-side Supabase client
│   ├── workers/
│   │   └── fakeDataWorker.ts # Web Worker — Faker.js off main thread
│   ├── utils/
│   │   └── api.ts            # External API helpers
│   ├── stores/               # Svelte stores
│   ├── types/                # Zod schemas + TS types
│   └── components/
│       ├── PersonCard.svelte
│       ├── NetworkCard.svelte
│       ├── LocationCard.svelte
│       ├── CreditCardComp.svelte   # 3D flip
│       ├── CompanyCard.svelte
│       ├── VehicleCard.svelte
│       ├── CryptoCard.svelte
│       ├── InternetCard.svelte
│       ├── QuoteCard.svelte
│       ├── StatsPanel.svelte       # ECharts
│       ├── HistoryPanel.svelte
│       └── GenerateControls.svelte
└── routes/
    ├── +page.svelte
    ├── +layout.svelte
    └── api/
        ├── generate/+server.ts
        ├── ip/+server.ts
        ├── quote/+server.ts
        ├── cities/+server.ts
        └── history/
            ├── +server.ts
            └── stats/+server.ts
```

---

## Production Build

```bash
npm run build
node build/index.js

# Custom port
PORT=3000 node build/index.js
```

Uses `@sveltejs/adapter-node` — outputs a plain Node.js server, no edge runtime required.

---

## Known Issues & Fixes

**`faker.setLocale is not a function`** — removed in Faker v9. Fixed: each locale uses `new Faker({ locale: [...] })`.

**`location.country_code missing in locale`** — fixed by adding `base` to every locale chain and replacing `f.location.countryCode()` with a hardcoded ISO 3166-1 array covering all 249 countries.

**`ERESOLVE` on npm install** — `cmdk-sv`, `bits-ui`, `melt-ui`, `formsnap`, `sveltekit-superforms`, `svelte-motion`, `vaul-svelte`, `mode-watcher` were unused Svelte 4 remnants. Removed from `package.json`.

**`sveltekit is not exported`** — `vite.config.ts` imported from wrong package. Fixed: `import { sveltekit } from '@sveltejs/kit/vite'`.

---

## Disclaimer

All generated data is entirely fictional — names, SSNs, card numbers, addresses, wallet keys. Credit card numbers pass Luhn validation but are not real or usable. Do not use generated data to impersonate real people or commit fraud.