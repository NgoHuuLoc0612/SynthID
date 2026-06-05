import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cachedFetch, TTL } from '$lib/server/redis';
import { fetchRealIp } from '$lib/utils/api';

export const GET: RequestHandler = async () => {
  const data = await cachedFetch('ipify:current', fetchRealIp, TTL.IP_INFO);

  return json({
    success: true,
    data,
    cached: false,
    generatedAt: new Date().toISOString()
  }, {
    headers: { 'Cache-Control': 'public, max-age=60' }
  });
};
