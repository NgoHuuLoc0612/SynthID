import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cachedFetch, TTL, cacheGet, cacheSet } from '$lib/server/redis';
import { fetchRandomQuote } from '$lib/utils/api';

export const GET: RequestHandler = async ({ url }) => {
  const tags = url.searchParams.get('tags')?.split(',').filter(Boolean);
  const cacheKey = `quotable:${tags?.join('-') ?? 'any'}:${Math.floor(Date.now() / 600000)}`;

  const cached = await cacheGet(cacheKey);
  if (cached) {
    return json({ success: true, data: cached, cached: true, generatedAt: new Date().toISOString() });
  }

  const quote = await fetchRandomQuote(tags);
  if (quote) {
    await cacheSet(cacheKey, quote, TTL.QUOTE);
  }

  return json({
    success: true,
    data: quote,
    cached: false,
    generatedAt: new Date().toISOString()
  });
};
