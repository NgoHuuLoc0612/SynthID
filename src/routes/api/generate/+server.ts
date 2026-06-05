import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { GenerateRequestSchema } from '$lib/types';
import { db } from '$lib/server/db';
import { generatedProfiles, generationStats } from '$lib/server/db/schema';
import { cacheGet, cacheSet, cachedFetch, checkRateLimit, TTL, incrCounter } from '$lib/server/redis';
import {
  fetchRealIp, fetchRandomQuote, fetchRandomUser,
  fetchRandomCity, reverseGeocode
} from '$lib/utils/api';
import { faker } from '@faker-js/faker';
import { eq, sql } from 'drizzle-orm';
import { env } from '$env/dynamic/private';
import { z } from 'zod';

export const POST: RequestHandler = async ({ request, locals }) => {
  const startTime = Date.now();
  const { sessionId } = locals;

  // ── Parse & validate request ──────────────────────────────────────────────
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw error(400, 'Invalid JSON body');
  }

  const parsed = GenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    throw error(400, JSON.stringify(parsed.error.flatten()));
  }

  const config = parsed.data;

  // ── Rate limiting ─────────────────────────────────────────────────────────
  const rateLimit = await checkRateLimit(`gen:${sessionId}`, 60, 60);
  if (!rateLimit.allowed) {
    return json(
      { success: false, error: 'Rate limit exceeded. Try again in a moment.' },
      { status: 429, headers: { 'Retry-After': rateLimit.reset.toString() } }
    );
  }

  // ── Fetch external data with caching ──────────────────────────────────────
  const [realIp, quote, randomUser] = await Promise.allSettled([
    config.includeRealIp
      ? cachedFetch('ipify:current', fetchRealIp, TTL.IP_INFO)
      : Promise.resolve(null),

    config.includeQuote
      ? cachedFetch('quotable:random', () => fetchRandomQuote(), TTL.QUOTE)
      : Promise.resolve(null),

    config.includeRandomUser && config.types.some(t => t === 'person' || t === 'full_profile')
      ? cachedFetch(
          `randomuser:${config.locale}:${Math.floor(Date.now() / 300000)}`,
          () => fetchRandomUser(config.locale),
          TTL.USER_PROFILE
        )
      : Promise.resolve(null)
  ]);

  // ── GeoDB city (if location requested) ───────────────────────────────────
  let geoCity = null;
  if (
    env.RAPIDAPI_KEY &&
    (config.types.includes('location') || config.types.includes('full_profile'))
  ) {
    geoCity = await cachedFetch(
      `geodb:random:${Math.floor(Date.now() / 3600000)}`,
      () => fetchRandomCity(env.RAPIDAPI_KEY as string),
      TTL.CITY
    ).catch(() => null);
  }

  // ── Set faker locale ────────────────────────────────────────────────────
  const localeMap: Record<string, string> = {
    en_US: 'en', en_GB: 'en_GB', de_DE: 'de', fr_FR: 'fr',
    ja_JP: 'ja', zh_CN: 'zh_CN', pt_BR: 'pt_BR', es_ES: 'es',
    ru_RU: 'ru', ko_KR: 'ko', ar_SA: 'ar', vi_VN: 'vi'
  };

  try {
    const fl = localeMap[config.locale] ?? 'en';
    faker.setLocale(fl as Parameters<typeof faker.setLocale>[0]);
  } catch {
    faker.setLocale('en');
  }

  if (config.seed) faker.seed(parseInt(config.seed, 36) || 0);

  // ── Generate profiles ─────────────────────────────────────────────────────
  const generateAll = config.types.includes('full_profile');
  const profiles = [];

  for (let i = 0; i < config.count; i++) {
    const profileId = faker.string.uuid();
    const profile: Record<string, unknown> = {
      id: profileId,
      generatedAt: new Date().toISOString(),
      locale: config.locale
    };

    // Person
    if (generateAll || config.types.includes('person')) {
      const ruData = randomUser.status === 'fulfilled' ? randomUser.value : null;
      profile['person'] = buildPerson(faker, ruData, config.locale);
    }

    // Network
    if (generateAll || config.types.includes('network')) {
      const realIpData = realIp.status === 'fulfilled' ? realIp.value : null;
      profile['network'] = buildNetwork(faker, realIpData);
    }

    // Location
    if (generateAll || config.types.includes('location')) {
      profile['location'] = buildLocation(faker, geoCity);
    }

    // Credit Card
    if (generateAll || config.types.includes('credit_card')) {
      const person = profile['person'] as Record<string, unknown> | undefined;
      const name = typeof person?.['fullName'] === 'string' ? person['fullName'] : faker.person.fullName();
      profile['creditCard'] = buildCreditCard(faker, name);
    }

    // Company
    if (generateAll || config.types.includes('company')) {
      profile['company'] = buildCompany(faker);
    }

    // Vehicle
    if (generateAll || config.types.includes('vehicle')) {
      const person = profile['person'] as Record<string, unknown> | undefined;
      const name = typeof person?.['fullName'] === 'string' ? person['fullName'] : faker.person.fullName();
      profile['vehicle'] = buildVehicle(faker, name);
    }

    // Crypto
    if (generateAll || config.types.includes('cryptocurrency')) {
      profile['crypto'] = buildCrypto(faker);
    }

    // Internet
    if (generateAll || config.types.includes('internet')) {
      profile['internet'] = buildInternet(faker);
    }

    // Attach external data
    if (quote.status === 'fulfilled' && quote.value) {
      profile['quote'] = quote.value;
    }

    if (randomUser.status === 'fulfilled' && randomUser.value) {
      profile['randomUserData'] = randomUser.value;
    }

    profiles.push(profile);
  }

  // ── Persist to DB ─────────────────────────────────────────────────────────
  try {
    await db.insert(generatedProfiles).values(
      profiles.map(p => ({
        sessionId,
        infoType: generateAll ? 'full_profile' : config.types[0] ?? 'full_profile',
        locale: config.locale,
        data: p as Record<string, unknown>,
        ipAddress: realIp.status === 'fulfilled' && realIp.value
          ? realIp.value.v4
          : null,
        userAgent: request.headers.get('user-agent') ?? null
      }))
    );

    // Update stats
    const today = new Date().toISOString().split('T')[0] as string;
    const typeKey = generateAll ? 'full_profile' : (config.types[0] ?? 'full_profile');

    await db.insert(generationStats)
      .values({
        date: today,
        totalGenerated: profiles.length,
        byType: { [typeKey]: profiles.length },
        byLocale: { [config.locale]: profiles.length }
      })
      .onConflictDoUpdate({
        target: generationStats.date,
        set: {
          totalGenerated: sql`${generationStats.totalGenerated} + ${profiles.length}`,
          updatedAt: new Date()
        }
      });
  } catch (dbErr) {
    console.error('[DB] Failed to persist profiles:', dbErr);
    // Non-fatal — still return generated data
  }

  // Track API call counts in Redis
  await Promise.allSettled([
    config.includeRealIp && incrCounter(`stats:api:ipify:${new Date().toISOString().split('T')[0]}`),
    config.includeQuote && incrCounter(`stats:api:quotable:${new Date().toISOString().split('T')[0]}`),
    config.includeRandomUser && incrCounter(`stats:api:randomuser:${new Date().toISOString().split('T')[0]}`),
    geoCity && incrCounter(`stats:api:geodb:${new Date().toISOString().split('T')[0]}`)
  ]);

  const duration = Date.now() - startTime;

  return json({
    success: true,
    data: config.count === 1 ? profiles[0] : profiles,
    cached: false,
    generatedAt: new Date().toISOString(),
    duration,
    meta: {
      locale: config.locale,
      types: config.types,
      externalSources: {
        realIp: realIp.status === 'fulfilled' && realIp.value !== null,
        quote: quote.status === 'fulfilled' && quote.value !== null,
        randomUser: randomUser.status === 'fulfilled' && randomUser.value !== null,
        geodb: geoCity !== null
      }
    }
  });
};

export const GET: RequestHandler = async ({ url, locals }) => {
  // Quick single generate with GET
  const locale = url.searchParams.get('locale') ?? 'en_US';
  const type = url.searchParams.get('type') ?? 'full_profile';

  return POST({
    request: new Request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ types: [type], locale, count: 1 })
    }),
    locals,
    url,
    params: {},
    route: { id: null },
    isDataRequest: false,
    isSubRequest: false,
    platform: undefined,
    setHeaders: () => {},
    fetch: globalThis.fetch,
    getClientAddress: () => '0.0.0.0'
  } as Parameters<typeof POST>[0]);
};

// ── Builder functions ────────────────────────────────────────────────────────

function buildPerson(f: typeof faker, randomUser: unknown, locale: string): Record<string, unknown> {
  const ru = randomUser as {
    name?: { first?: string; last?: string; title?: string };
    email?: string;
    phone?: string;
    picture?: { large?: string };
    dob?: { date?: string; age?: number };
    location?: Record<string, unknown>;
  } | null;

  const gender = f.helpers.arrayElement(['male', 'female', 'other'] as const);
  const sexType: 'male' | 'female' = gender === 'other' ? f.helpers.arrayElement(['male', 'female']) : gender;
  const firstName = ru?.name?.first ?? f.person.firstName(sexType);
  const lastName = ru?.name?.last ?? f.person.lastName();
  const dob = ru?.dob?.date ? new Date(ru.dob.date) : f.date.birthdate({ min: 18, max: 75, mode: 'age' });

  const heightCm = sexType === 'female'
    ? f.number.int({ min: 152, max: 180 })
    : f.number.int({ min: 165, max: 198 });

  const weightKg = f.number.int({ min: 50, max: 105 });
  const avatarStyle = f.helpers.arrayElement(['adventurer', 'lorelei', 'micah', 'open-peeps', 'personas', 'pixel-art']);
  const avatarSeed = `${firstName}-${lastName}-${f.string.alphanumeric(6)}`;

  return {
    id: f.string.uuid(),
    firstName, lastName,
    fullName: `${firstName} ${lastName}`,
    prefix: f.helpers.maybe(() => f.person.prefix(), { probability: 0.25 }),
    suffix: f.helpers.maybe(() => f.person.suffix(), { probability: 0.08 }),
    gender,
    dateOfBirth: dob.toISOString().split('T')[0],
    age: ru?.dob?.age ?? (new Date().getFullYear() - dob.getFullYear()),
    zodiacSign: getZodiac(dob.getMonth() + 1, dob.getDate()),
    ssn: `${f.string.numeric(3)}-${f.string.numeric(2)}-${f.string.numeric(4)}`,
    passport: `${f.string.alpha({ length: 2, casing: 'upper' })}${f.string.numeric(7)}`,
    driverLicense: `${f.string.alpha({ length: 1, casing: 'upper' })}${f.string.numeric(8)}`,
    height: { cm: heightCm, ft: `${Math.floor(heightCm / 30.48)}'${Math.round((heightCm % 30.48) / 2.54)}"` },
    weight: { kg: weightKg, lbs: Math.round(weightKg * 2.205) },
    bloodType: f.helpers.arrayElement(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
    nationality: f.location.country(),
    ethnicity: f.helpers.arrayElement(['White', 'Hispanic/Latino', 'Black/African American', 'Asian', 'Pacific Islander', 'Native American', 'Middle Eastern', 'Mixed']),
    religion: f.helpers.maybe(() => f.helpers.arrayElement(['Christianity', 'Islam', 'Buddhism', 'Hinduism', 'Judaism', 'Atheism', 'Agnosticism']), { probability: 0.7 }),
    maritalStatus: f.helpers.arrayElement(['single', 'married', 'divorced', 'widowed', 'separated']),
    avatar: `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${encodeURIComponent(avatarSeed)}&size=200`,
    randomUserAvatar: ru?.picture?.large ?? null,
    email: ru?.email?.toLowerCase() ?? f.internet.email({ firstName, lastName }).toLowerCase(),
    emailAlt: f.helpers.maybe(() => f.internet.email().toLowerCase(), { probability: 0.5 }),
    phone: ru?.phone ?? f.phone.number(),
    phoneMobile: f.phone.number(),
    address: buildAddress(f)
  };
}

function buildAddress(f: typeof faker): Record<string, unknown> {
  return {
    street: f.location.street(),
    streetNumber: f.location.buildingNumber(),
    apartment: f.helpers.maybe(() => `Apt ${f.number.int({ min: 1, max: 999 })}${f.string.alpha({ length: 1, casing: 'upper' })}`, { probability: 0.35 }),
    city: f.location.city(),
    state: f.location.state(),
    stateCode: f.location.state({ abbreviated: true }),
    postalCode: f.location.zipCode(),
    country: f.location.country(),
    countryCode: f.location.countryCode(),
    coordinates: { lat: f.location.latitude(), lng: f.location.longitude() },
    timezone: f.location.timeZone()
  };
}

function buildNetwork(f: typeof faker, realIp: { v4: string; v6?: string } | null): Record<string, unknown> {
  const browser = f.helpers.arrayElement(['Chrome', 'Firefox', 'Safari', 'Edge', 'Opera', 'Brave']);
  const os = f.helpers.arrayElement(['Windows 11', 'Windows 10', 'macOS Sonoma', 'Ubuntu 22.04 LTS', 'Android 14', 'iOS 17.2']);
  const ver = `${f.number.int({ min: 90, max: 122 })}.0.${f.number.int({ min: 1000, max: 9999 })}.${f.number.int({ min: 0, max: 99 })}`;

  return {
    ip: {
      v4: realIp?.v4 ?? f.internet.ip(),
      v6: realIp?.v6 ?? f.internet.ipv6()
    },
    realIp: realIp?.v4,
    mac: Array.from({ length: 6 }, () => f.number.int({ min: 0, max: 255 }).toString(16).padStart(2, '0')).join(':').toUpperCase(),
    isp: f.helpers.arrayElement(['Comcast Xfinity', 'AT&T Internet', 'Charter Spectrum', 'Verizon FiOS', 'Cox Communications', 'CenturyLink', 'T-Mobile Home Internet', 'Starlink']),
    organization: f.helpers.maybe(() => f.company.name(), { probability: 0.5 }),
    asn: `AS${f.number.int({ min: 1000, max: 65000 })}`,
    hostname: `${f.internet.domainWord()}-${f.number.int({ min: 1, max: 99 })}.${f.helpers.arrayElement(['comcast', 'att', 'verizon', 'spectrum'])}.net`,
    browser, browserVersion: ver, os,
    userAgent: `Mozilla/5.0 (${os.startsWith('Windows') ? 'Windows NT 10.0; Win64; x64' : os.startsWith('macOS') ? 'Macintosh; Intel Mac OS X 10_15_7' : 'X11; Linux x86_64'}) AppleWebKit/537.36 (KHTML, like Gecko) ${browser}/${ver} Safari/537.36`,
    languages: f.helpers.arrayElements(['en-US', 'en-GB', 'fr-FR', 'de-DE', 'ja-JP', 'zh-CN', 'es-ES', 'pt-BR'], { min: 1, max: 4 }),
    connectionType: f.helpers.arrayElement(['fiber', 'broadband', 'cable', 'mobile', 'satellite']),
    downloadSpeed: parseFloat(f.number.float({ min: 25, max: 1200, fractionDigits: 1 }).toFixed(1)),
    uploadSpeed: parseFloat(f.number.float({ min: 5, max: 300, fractionDigits: 1 }).toFixed(1)),
    ping: f.number.int({ min: 2, max: 80 }),
    proxyDetected: f.datatype.boolean({ probability: 0.12 }),
    vpnDetected: f.datatype.boolean({ probability: 0.22 }),
    torDetected: f.datatype.boolean({ probability: 0.04 }),
    ports: f.helpers.arrayElements([21, 22, 23, 25, 53, 80, 110, 143, 443, 465, 587, 993, 995, 3306, 5432, 6379, 8080, 8443, 27017], { min: 2, max: 6 }),
    ssl: {
      version: f.helpers.weightedArrayElement([
        { weight: 3, value: 'TLS 1.3' },
        { weight: 1, value: 'TLS 1.2' }
      ]),
      cipher: f.helpers.arrayElement(['TLS_AES_256_GCM_SHA384', 'TLS_CHACHA20_POLY1305_SHA256', 'ECDHE-RSA-AES256-GCM-SHA384']),
      valid: true
    },
    dns: [
      f.helpers.arrayElement(['8.8.8.8', '1.1.1.1', '9.9.9.9', '208.67.222.222']),
      f.helpers.arrayElement(['8.8.4.4', '1.0.0.1', '9.9.9.10', '208.67.220.220'])
    ],
    subnet: `192.168.${f.number.int({ min: 0, max: 2 })}.0/24`,
    gateway: `192.168.${f.number.int({ min: 0, max: 2 })}.1`
  };
}

function buildLocation(f: typeof faker, geodb: unknown): Record<string, unknown> {
  const city = geodb as { name?: string; region?: string; country?: string; countryCode?: string; latitude?: number; longitude?: number; population?: number; elevationMeters?: number; timezone?: string } | null;

  const lat = city?.latitude ?? f.location.latitude();
  const lng = city?.longitude ?? f.location.longitude();

  const currencyData: Record<string, { name: string; symbol: string }> = {
    USD: { name: 'US Dollar', symbol: '$' }, EUR: { name: 'Euro', symbol: '€' },
    GBP: { name: 'British Pound', symbol: '£' }, JPY: { name: 'Japanese Yen', symbol: '¥' },
    CNY: { name: 'Chinese Yuan', symbol: '¥' }, KRW: { name: 'South Korean Won', symbol: '₩' },
    BRL: { name: 'Brazilian Real', symbol: 'R$' }, RUB: { name: 'Russian Ruble', symbol: '₽' },
    INR: { name: 'Indian Rupee', symbol: '₹' }, AUD: { name: 'Australian Dollar', symbol: 'A$' }
  };

  const currencyCode = f.helpers.arrayElement(Object.keys(currencyData)) as string;
  const currencyInfo = currencyData[currencyCode] ?? { name: 'US Dollar', symbol: '$' };

  const continents = ['North America', 'South America', 'Europe', 'Asia', 'Africa', 'Oceania', 'Antarctica'];

  return {
    city: city?.name ?? f.location.city(),
    region: city?.region ?? f.location.state(),
    country: city?.country ?? f.location.country(),
    countryCode: city?.countryCode ?? f.location.countryCode(),
    continent: f.helpers.arrayElement(continents),
    lat, lng,
    altitude: f.helpers.maybe(() => f.number.int({ min: 0, max: 3800 }), { probability: 0.6 }),
    timezone: city?.timezone ?? f.location.timeZone(),
    population: city?.population ?? f.number.int({ min: 10000, max: 15000000 }),
    elevation: city?.elevationMeters ?? f.number.int({ min: 0, max: 3000 }),
    areaCode: f.string.numeric(3),
    postalCode: f.location.zipCode(),
    currency: { code: currencyCode, ...currencyInfo },
    language: { code: f.helpers.arrayElement(['en', 'fr', 'de', 'ja', 'zh', 'es', 'ru', 'pt', 'ar', 'ko', 'vi']), name: f.helpers.arrayElement(['English', 'French', 'German', 'Japanese', 'Chinese', 'Spanish', 'Russian', 'Portuguese', 'Arabic', 'Korean', 'Vietnamese']) },
    callingCode: `+${f.number.int({ min: 1, max: 998 })}`,
    mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}&zoom=12`
  };
}

function buildCreditCard(f: typeof faker, holderName: string): Record<string, unknown> {
  const types = ['Visa', 'Mastercard', 'Amex', 'Discover', 'JCB', 'UnionPay', 'Maestro', 'Diners'] as const;
  const type = f.helpers.weightedArrayElement([
    { weight: 4, value: 'Visa' as const }, { weight: 3, value: 'Mastercard' as const },
    { weight: 1, value: 'Amex' as const }, { weight: 1, value: 'Discover' as const },
    { weight: 0.5, value: 'JCB' as const }, { weight: 0.5, value: 'UnionPay' as const }
  ]);

  const prefixes: Record<string, string> = {
    Visa: '4', Mastercard: '5', Amex: '37', Discover: '6011',
    JCB: '3528', UnionPay: '62', Maestro: '6304', Diners: '36'
  };

  const isAmex = type === 'Amex';
  const isDiners = type === 'Diners';
  const length = isAmex ? 15 : isDiners ? 14 : 16;
  const prefix = prefixes[type] ?? '4';

  let rawNum = prefix;
  while (rawNum.length < length - 1) rawNum += f.number.int({ min: 0, max: 9 });

  // Luhn check digit
  const digits = rawNum.split('').map(Number);
  let sum = 0; let alt = true;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits[i] ?? 0;
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d; alt = !alt;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  const number = rawNum + checkDigit;

  const fmt = isAmex
    ? `${number.slice(0, 4)} ${number.slice(4, 10)} ${number.slice(10)}`
    : isDiners
    ? `${number.slice(0, 4)} ${number.slice(4, 10)} ${number.slice(10)}`
    : `${number.slice(0, 4)} ${number.slice(4, 8)} ${number.slice(8, 12)} ${number.slice(12)}`;

  const expiryYear = f.number.int({ min: new Date().getFullYear() + 1, max: new Date().getFullYear() + 6 });
  const expiryMonth = f.number.int({ min: 1, max: 12 }).toString().padStart(2, '0');

  const bankMap: Record<string, string> = {
    Visa: 'Bank of America', Mastercard: 'Citibank N.A.', Amex: 'American Express Company',
    Discover: 'Discover Financial Services', JCB: 'JCB Co., Ltd.',
    UnionPay: 'China UnionPay Co., Ltd.', Maestro: 'Maestro', Diners: 'Diners Club International'
  };

  return {
    type, number, numberFormatted: fmt,
    cvv: isAmex ? f.string.numeric(4) : f.string.numeric(3),
    expiryMonth,
    expiryYear: expiryYear.toString().slice(-2),
    expiryFormatted: `${expiryMonth}/${expiryYear.toString().slice(-2)}`,
    holderName,
    issuerBank: bankMap[type] ?? 'Unknown',
    issuerCountry: f.location.country(),
    issuedDate: f.date.past({ years: 4 }).toISOString().split('T')[0],
    creditLimit: f.helpers.arrayElement([500, 1000, 2500, 5000, 7500, 10000, 15000, 25000, 50000]),
    billingAddress: buildAddress(f),
    swift: `${f.string.alpha({ length: 4, casing: 'upper' })}${f.location.countryCode()}${f.string.alphanumeric(2).toUpperCase()}${f.string.alphanumeric(3).toUpperCase()}`,
    iban: `${f.location.countryCode()}${f.string.numeric(2)}${f.string.alphanumeric(4).toUpperCase()}${f.string.numeric(14)}`
  };
}

function buildCompany(f: typeof faker): Record<string, unknown> {
  const rawName = f.company.name().replace(/[^a-zA-Z0-9\s&]/g, '').trim();
  const domain = rawName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '').slice(0, 20) + '.com';
  const logoStyle = f.helpers.arrayElement(['shapes', 'identicon', 'bottts', 'rings']);
  const logoSeed = f.string.alphanumeric(10);

  return {
    name: rawName,
    legalName: `${rawName} ${f.helpers.arrayElement(['Inc.', 'LLC', 'Corp.', 'Ltd.', 'GmbH', 'S.A.'])}`,
    ticker: f.helpers.maybe(() => f.string.alpha({ length: f.number.int({ min: 2, max: 5 }), casing: 'upper' }), { probability: 0.4 }),
    type: f.helpers.arrayElement(['LLC', 'Corp', 'Inc', 'Ltd', 'GmbH', 'SA']),
    industry: f.helpers.arrayElement(['Technology', 'Finance', 'Healthcare', 'Retail', 'Manufacturing', 'Energy', 'Real Estate', 'Media', 'Transportation', 'Education', 'Telecommunications', 'Pharmaceuticals']),
    sector: f.helpers.arrayElement(['Software Development', 'Investment Banking', 'Biotech', 'E-Commerce', 'Oil & Gas', 'Renewable Energy', 'SaaS', 'Consulting', 'Consumer Goods']),
    founded: f.number.int({ min: 1940, max: 2023 }),
    employees: f.number.int({ min: 2, max: 500000 }),
    revenue: f.number.int({ min: 50000, max: 500000000000 }),
    website: `https://www.${domain}`,
    email: `info@${domain}`,
    phone: f.phone.number(),
    description: f.company.catchPhrase(),
    ceo: f.person.fullName(),
    headquarters: buildAddress(f),
    logo: `https://api.dicebear.com/7.x/${logoStyle}/svg?seed=${logoSeed}&size=128`,
    logoAlt: `https://logo.clearbit.com/${domain}`,
    ein: `${f.string.numeric(2)}-${f.string.numeric(7)}`,
    duns: f.string.numeric(9),
    naicsCode: f.string.numeric(6),
    stockExchange: f.helpers.maybe(() => f.helpers.arrayElement(['NYSE', 'NASDAQ', 'LSE', 'TSE', 'HKEX', 'Euronext', 'SIX', 'ASX']), { probability: 0.35 }),
    socialMedia: {
      twitter: `@${f.internet.username()}`,
      linkedin: `https://linkedin.com/company/${f.internet.username()}`,
      facebook: f.helpers.maybe(() => `https://facebook.com/${f.internet.username()}`, { probability: 0.6 })
    }
  };
}

function buildVehicle(f: typeof faker, owner: string): Record<string, unknown> {
  const vehicleData: Record<string, string[]> = {
    Toyota: ['Camry', 'Corolla', 'RAV4', 'Highlander', 'Prius', 'Tacoma', '4Runner'],
    Ford: ['F-150', 'Mustang', 'Explorer', 'Escape', 'Edge', 'Bronco'],
    Honda: ['Civic', 'Accord', 'CR-V', 'Pilot', 'HR-V', 'Ridgeline'],
    Chevrolet: ['Silverado', 'Equinox', 'Malibu', 'Traverse', 'Blazer'],
    BMW: ['3 Series', '5 Series', 'X3', 'X5', 'M3', 'M5', '7 Series'],
    Mercedes: ['C-Class', 'E-Class', 'GLE', 'S-Class', 'GLC', 'AMG GT'],
    Audi: ['A4', 'Q5', 'A6', 'Q7', 'A3', 'RS6', 'e-tron'],
    Tesla: ['Model 3', 'Model Y', 'Model S', 'Model X', 'Cybertruck'],
    Volkswagen: ['Golf', 'Passat', 'Tiguan', 'Atlas', 'Jetta'],
    Hyundai: ['Sonata', 'Tucson', 'Elantra', 'Santa Fe', 'Palisade'],
    Nissan: ['Altima', 'Rogue', 'Sentra', 'Pathfinder', 'Murano', 'Frontier'],
    Kia: ['Optima', 'Sportage', 'Telluride', 'Sorento', 'EV6'],
    Subaru: ['Outback', 'Forester', 'Impreza', 'Crosstrek', 'Ascent'],
    Mazda: ['Mazda3', 'Mazda6', 'CX-5', 'CX-9', 'MX-5 Miata']
  };

  const make = f.helpers.arrayElement(Object.keys(vehicleData)) as string;
  const models = vehicleData[make] ?? ['Sedan'];
  const model = f.helpers.arrayElement(models) as string;
  const year = f.number.int({ min: 2008, max: 2024 });

  // Generate VIN
  const vinChars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  const vin = Array.from({ length: 17 }, () => vinChars[Math.floor(Math.random() * vinChars.length)] ?? '0').join('');

  return {
    vin, make, model, year,
    color: f.vehicle.color(),
    type: f.helpers.arrayElement(['Sedan', 'SUV', 'Truck', 'Coupe', 'Hatchback', 'Minivan', 'Convertible']),
    fuelType: make === 'Tesla' ? 'Electric' : f.helpers.weightedArrayElement([
      { weight: 6, value: 'Gasoline' }, { weight: 2, value: 'Hybrid' },
      { weight: 1, value: 'Electric' }, { weight: 1, value: 'Diesel' }
    ]),
    transmission: f.helpers.weightedArrayElement([
      { weight: 6, value: 'Automatic' }, { weight: 2, value: 'Manual' }, { weight: 2, value: 'CVT' }
    ]),
    mileage: f.number.int({ min: 0, max: 180000 }),
    plateNumber: `${f.string.alpha({ length: 3, casing: 'upper' })}${f.string.numeric(4)}`,
    plateState: f.location.state({ abbreviated: true }),
    registrationDate: f.date.past({ years: 3 }).toISOString().split('T')[0],
    expirationDate: f.date.future({ years: 2 }).toISOString().split('T')[0],
    insuranceCompany: f.helpers.arrayElement(['State Farm', 'GEICO', 'Progressive', 'Allstate', 'USAA', 'Liberty Mutual', 'Farmers', 'Nationwide']),
    insurancePolicy: `${f.string.alpha({ length: 2, casing: 'upper' })}-${f.string.numeric(8)}-${f.string.alpha({ length: 2, casing: 'upper' })}`,
    owner
  };
}

function buildCrypto(f: typeof faker): Record<string, unknown> {
  const btcChars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const btcAddress = '1' + Array.from({ length: 33 }, () => btcChars[Math.floor(Math.random() * btcChars.length)] ?? '1').join('');
  const ethAddress = '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

  const mnemonicPool = ['abandon', 'ability', 'able', 'about', 'above', 'absent', 'absorb', 'abstract', 'absurd', 'abuse', 'access', 'accident', 'account', 'accuse', 'achieve', 'acid', 'acoustic', 'acquire', 'across', 'act', 'action', 'actor', 'actual', 'adapt', 'address', 'adjust', 'admit', 'adult', 'advance', 'advice', 'aerobic', 'afford', 'afraid', 'again', 'agent', 'agree', 'ahead', 'aim', 'air', 'airport', 'aisle', 'alarm', 'album', 'alcohol', 'alert', 'alien', 'alley', 'allow', 'almost', 'alone'];

  return {
    bitcoin: {
      address: btcAddress,
      privateKey: Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      balance: parseFloat(f.number.float({ min: 0, max: 5, fractionDigits: 8 }).toFixed(8)),
      network: 'mainnet'
    },
    ethereum: {
      address: ethAddress,
      privateKey: '0x' + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      balance: parseFloat(f.number.float({ min: 0, max: 30, fractionDigits: 6 }).toFixed(6)),
      network: 'mainnet'
    },
    wallet: {
      mnemonic: f.helpers.arrayElements(mnemonicPool, { min: 12, max: 12 }),
      passphrase: f.internet.password({ length: 24 }),
      derivationPath: "m/44'/0'/0'/0/0"
    },
    exchanges: Array.from({ length: f.number.int({ min: 1, max: 3 }) }, () => ({
      name: f.helpers.arrayElement(['Binance', 'Coinbase', 'Kraken', 'KuCoin', 'Bybit', 'OKX', 'Bitfinex', 'Gemini']),
      username: f.internet.username(),
      email: f.internet.email().toLowerCase(),
      twoFa: f.string.numeric(6),
      apiKey: f.string.alphanumeric(32)
    }))
  };
}

function buildInternet(f: typeof faker): Record<string, unknown> {
  const username = f.internet.username();
  const domain = f.internet.domainName();
  const password = f.internet.password({ length: 20, memorable: false });

  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNum = /[0-9]/.test(password);
  const hasSpec = /[!@#$%^&*]/.test(password);
  const strengthScore = [password.length > 14, hasUpper, hasLower, hasNum, hasSpec].filter(Boolean).length;
  const strength = strengthScore >= 5 ? 'very-strong' : strengthScore >= 4 ? 'strong' : strengthScore >= 3 ? 'fair' : 'weak';

  return {
    username,
    password,
    passwordStrength: strength,
    email: f.internet.email().toLowerCase(),
    emailProvider: f.helpers.arrayElement(['gmail.com', 'yahoo.com', 'outlook.com', 'protonmail.com', 'icloud.com', 'fastmail.com', 'tutanota.com']),
    domain,
    website: `https://${domain}`,
    ipv4: f.internet.ip(),
    ipv6: f.internet.ipv6(),
    macAddress: Array.from({ length: 6 }, () => f.number.int({ min: 0, max: 255 }).toString(16).padStart(2, '0')).join(':').toUpperCase(),
    userAgent: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${f.number.int({ min: 110, max: 122 })}.0.0.0 Safari/537.36`,
    cookieId: f.string.uuid(),
    googleAnalyticsId: `G-${f.string.alphanumeric(10).toUpperCase()}`,
    socialAccounts: {
      twitter: `@${username}`,
      instagram: username.toLowerCase(),
      facebook: `${f.person.firstName().toLowerCase()}.${f.person.lastName().toLowerCase()}${f.number.int({ min: 10, max: 99 })}`,
      github: username.toLowerCase(),
      linkedin: `in/${username}-${f.string.alphanumeric(4)}`,
      reddit: `u/${username}`,
      discord: `${username}#${f.string.numeric(4)}`
    },
    apiKeys: {
      aws: `AKIA${f.string.alphanumeric(16).toUpperCase()}`,
      stripe: `sk_live_${f.string.alphanumeric(24)}`,
      twilio: `AC${f.string.alphanumeric(32).toLowerCase()}`
    },
    sshKey: {
      publicKey: `ssh-rsa AAAA${f.string.alphanumeric(68)}... ${f.internet.email()}`,
      fingerprint: `SHA256:${f.string.alphanumeric(43)}`,
      type: 'RSA 4096'
    }
  };
}

function getZodiac(month: number, day: number): string {
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return '♑ Capricorn';
  if (month === 1 || (month === 2 && day <= 18)) return '♒ Aquarius';
  if (month === 2 || (month === 3 && day <= 20)) return '♓ Pisces';
  if (month === 3 || (month === 4 && day <= 19)) return '♈ Aries';
  if (month === 4 || (month === 5 && day <= 20)) return '♉ Taurus';
  if (month === 5 || (month === 6 && day <= 20)) return '♊ Gemini';
  if (month === 6 || (month === 7 && day <= 22)) return '♋ Cancer';
  if (month === 7 || (month === 8 && day <= 22)) return '♌ Leo';
  if (month === 8 || (month === 9 && day <= 22)) return '♍ Virgo';
  if (month === 9 || (month === 10 && day <= 22)) return '♎ Libra';
  if (month === 10 || (month === 11 && day <= 21)) return '♏ Scorpio';
  return '♐ Sagittarius';
}
