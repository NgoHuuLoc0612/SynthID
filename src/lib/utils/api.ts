import type { Quote, Location } from '$lib/types';

// ─── ipify ──────────────────────────────────────────────────────────────────
export async function fetchRealIp(): Promise<{ v4: string; v6?: string }> {
  const [v4Result, v6Result] = await Promise.allSettled([
    fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(5000) }).then(r => r.json() as Promise<{ ip: string }>),
    fetch('https://api6.ipify.org?format=json', { signal: AbortSignal.timeout(5000) }).then(r => r.json() as Promise<{ ip: string }>)
  ]);
  
  const v4 = v4Result.status === 'fulfilled' ? v4Result.value.ip : '0.0.0.0';
  const v6 = v6Result.status === 'fulfilled' ? v6Result.value.ip : undefined;
  
  return { v4, v6 };
}

// ─── Nominatim (OpenStreetMap) ───────────────────────────────────────────────
export interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address: {
    road?: string;
    city?: string;
    city_district?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
  extratags?: Record<string, string>;
}

export async function reverseGeocode(lat: number, lon: number): Promise<NominatimResult | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&extratags=1`;
  
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'FakeInfo/1.0 (educational purposes)' },
      signal: AbortSignal.timeout(8000)
    });
    
    if (!res.ok) return null;
    return await res.json() as NominatimResult;
  } catch {
    return null;
  }
}

export async function searchLocation(query: string): Promise<NominatimResult[]> {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5`;
  
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'FakeInfo/1.0 (educational purposes)' },
      signal: AbortSignal.timeout(8000)
    });
    
    if (!res.ok) return [];
    return await res.json() as NominatimResult[];
  } catch {
    return [];
  }
}

// ─── Quotable API ────────────────────────────────────────────────────────────
export interface QuotableResponse {
  _id: string;
  content: string;
  author: string;
  tags: string[];
  authorSlug: string;
  length: number;
  dateAdded: string;
  dateModified: string;
}

export async function fetchRandomQuote(tags?: string[]): Promise<Quote | null> {
  const tagParam = tags?.length ? `&tags=${tags.join('|')}` : '';
  const url = `https://api.quotable.io/random?minLength=50&maxLength=300${tagParam}`;
  
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000)
    });
    
    if (!res.ok) return null;
    const data = await res.json() as QuotableResponse;
    
    return {
      content: data.content,
      author: data.author,
      tags: data.tags,
      authorSlug: data.authorSlug,
      length: data.length
    };
  } catch {
    return null;
  }
}

// ─── Random User API ─────────────────────────────────────────────────────────
export interface RandomUserResult {
  gender: string;
  name: { title: string; first: string; last: string };
  location: {
    street: { number: number; name: string };
    city: string; state: string; country: string;
    postcode: string | number;
    coordinates: { latitude: string; longitude: string };
    timezone: { offset: string; description: string };
  };
  email: string;
  login: {
    uuid: string; username: string; password: string;
    salt: string; md5: string; sha1: string; sha256: string;
  };
  dob: { date: string; age: number };
  registered: { date: string; age: number };
  phone: string;
  cell: string;
  picture: { large: string; medium: string; thumbnail: string };
  nat: string;
}

export interface RandomUserResponse {
  results: RandomUserResult[];
  info: { seed: string; results: number; page: number; version: string };
}

export async function fetchRandomUser(locale?: string): Promise<RandomUserResult | null> {
  const natMap: Record<string, string> = {
    en_US: 'us', en_GB: 'gb', de_DE: 'de', fr_FR: 'fr', au: 'au',
    es_ES: 'es', fi: 'fi', dk: 'dk', nl: 'nl', no: 'no', nz: 'nz'
  };
  
  const nat = locale ? (natMap[locale] ?? 'us') : 'us';
  const url = `https://randomuser.me/api/?nat=${nat}&inc=name,location,email,login,dob,phone,cell,picture,nat,gender`;
  
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = await res.json() as RandomUserResponse;
    return data.results[0] ?? null;
  } catch {
    return null;
  }
}

// ─── GeoDB Cities API ────────────────────────────────────────────────────────
export interface GeoDBCity {
  id: number;
  wikiDataId: string;
  type: string;
  city: string;
  name: string;
  country: string;
  countryCode: string;
  region: string;
  regionCode: string;
  latitude: number;
  longitude: number;
  population: number;
  elevationMeters?: number;
  timezone?: string;
}

export interface GeoDBResponse {
  data: GeoDBCity[];
  metadata: { currentOffset: number; totalCount: number };
  links: { rel: string; href: string }[];
}

export async function fetchRandomCity(
  apiKey: string,
  options?: { minPopulation?: number; countryIds?: string }
): Promise<GeoDBCity | null> {
  const minPop = options?.minPopulation ?? 100000;
  const country = options?.countryIds ? `&countryIds=${options.countryIds}` : '';
  const offset = Math.floor(Math.random() * 100);
  
  const url = `https://wft-geo-db.p.rapidapi.com/v1/geo/cities?minPopulation=${minPop}&limit=1&offset=${offset}&types=CITY${country}&sort=-population`;
  
  try {
    const res = await fetch(url, {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': 'wft-geo-db.p.rapidapi.com'
      },
      signal: AbortSignal.timeout(10000)
    });
    
    if (!res.ok) return null;
    const data = await res.json() as GeoDBResponse;
    return data.data[0] ?? null;
  } catch {
    return null;
  }
}

export async function fetchCitiesNearLocation(
  apiKey: string,
  lat: number,
  lng: number,
  radius: number = 100
): Promise<GeoDBCity[]> {
  const url = `https://wft-geo-db.p.rapidapi.com/v1/geo/locations/${lat}${lng >= 0 ? '+' : ''}${lng}/nearbyCities?radius=${radius}&limit=5&sort=population`;
  
  try {
    const res = await fetch(url, {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': 'wft-geo-db.p.rapidapi.com'
      },
      signal: AbortSignal.timeout(10000)
    });
    
    if (!res.ok) return [];
    const data = await res.json() as GeoDBResponse;
    return data.data;
  } catch {
    return [];
  }
}

// ─── DiceBear Avatar ─────────────────────────────────────────────────────────
export type DiceBearStyle =
  | 'adventurer' | 'adventurer-neutral' | 'avataaars' | 'avataaars-neutral'
  | 'big-ears' | 'big-ears-neutral' | 'big-smile' | 'bottts' | 'bottts-neutral'
  | 'croodles' | 'croodles-neutral' | 'fun-emoji' | 'icons' | 'identicon'
  | 'initials' | 'lorelei' | 'lorelei-neutral' | 'micah' | 'miniavs'
  | 'notionists' | 'notionists-neutral' | 'open-peeps' | 'personas'
  | 'pixel-art' | 'pixel-art-neutral' | 'rings' | 'shapes' | 'thumbs';

export function getDiceBearUrl(
  style: DiceBearStyle,
  seed: string,
  options?: { size?: number; backgroundColor?: string }
): string {
  const size = options?.size ?? 200;
  const bg = options?.backgroundColor ? `&backgroundColor=${options.backgroundColor}` : '';
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${encodeURIComponent(seed)}&size=${size}${bg}`;
}

// Clearbit Logo API
export function getClearbitLogoUrl(domain: string, size?: number): string {
  const s = size ?? 128;
  return `https://logo.clearbit.com/${domain}?size=${s}`;
}
