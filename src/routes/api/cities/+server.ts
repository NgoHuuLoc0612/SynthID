import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cachedFetch, TTL } from '$lib/server/redis';
import { fetchRandomCity, fetchCitiesNearLocation } from '$lib/utils/api';
import { env } from '$env/dynamic/private';

export const GET: RequestHandler = async ({ url }) => {
  if (!env.RAPIDAPI_KEY) {
    throw error(503, 'GeoDB API key not configured');
  }

  const type = url.searchParams.get('type') ?? 'random';
  const lat = parseFloat(url.searchParams.get('lat') ?? '0');
  const lng = parseFloat(url.searchParams.get('lng') ?? '0');
  const radius = parseInt(url.searchParams.get('radius') ?? '100', 10);
  const minPop = parseInt(url.searchParams.get('minPop') ?? '100000', 10);
  const countryIds = url.searchParams.get('country') ?? undefined;

  if (type === 'nearby' && lat && lng) {
    const cacheKey = `geodb:nearby:${Math.round(lat * 10)}-${Math.round(lng * 10)}:${radius}`;
    const cities = await cachedFetch(
      cacheKey,
      () => fetchCitiesNearLocation(env.RAPIDAPI_KEY as string, lat, lng, radius),
      TTL.CITY
    );

    return json({ success: true, data: cities, cached: false, generatedAt: new Date().toISOString() });
  }

  // Random city
  const cacheKey = `geodb:random:${countryIds ?? 'world'}:${minPop}:${Math.floor(Date.now() / 3600000)}`;
  const city = await cachedFetch(
    cacheKey,
    () => fetchRandomCity(env.RAPIDAPI_KEY as string, { minPopulation: minPop, countryIds }),
    TTL.CITY
  );

  return json({
    success: true,
    data: city,
    cached: false,
    generatedAt: new Date().toISOString()
  });
};
