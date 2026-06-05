import Redis from 'ioredis';
import { env } from '$env/dynamic/private';

// Singleton Redis client
let redisClient: Redis | null = null;

export function getRedis(): Redis {
  if (!redisClient) {
    const redisUrl = env.REDIS_URL ?? 'redis://localhost:6379';
    
    redisClient = new Redis(redisUrl, {
      password: env.REDIS_PASSWORD || undefined,
      maxRetriesPerRequest: 3,
      retryStrategy: (times: number) => {
        if (times > 3) return null;
        return Math.min(times * 200, 1000);
      },
      enableOfflineQueue: false,
      lazyConnect: true,
      enableReadyCheck: true
    });

    redisClient.on('error', (err: Error) => {
      console.error('[Redis] Error:', err.message);
    });

    redisClient.on('connect', () => {
      console.log('[Redis] Connected to Memurai/Redis');
    });
  }

  return redisClient;
}

// Cache TTL constants (seconds)
export const TTL = {
  IP_INFO: 3600,        // 1 hour
  QUOTE: 900,           // 15 minutes
  CITY: 86400,          // 24 hours
  USER_PROFILE: 300,    // 5 minutes
  GEO_LOCATION: 1800,   // 30 minutes
  STATS: 60,            // 1 minute
  RATE_LIMIT: 60        // 1 minute window
} as const;

// Generic cache get with JSON parsing
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const redis = getRedis();
    const value = await redis.get(key);
    if (!value) return null;
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

// Generic cache set with TTL
export async function cacheSet(
  key: string,
  value: unknown,
  ttl: number = TTL.IP_INFO
): Promise<void> {
  try {
    const redis = getRedis();
    await redis.setex(key, ttl, JSON.stringify(value));
  } catch (err) {
    console.error('[Redis] Cache set failed:', err);
  }
}

// Cache delete
export async function cacheDel(key: string): Promise<void> {
  try {
    const redis = getRedis();
    await redis.del(key);
  } catch (err) {
    console.error('[Redis] Cache del failed:', err);
  }
}

// Rate limiting
export async function checkRateLimit(
  identifier: string,
  limit: number = 30,
  window: number = TTL.RATE_LIMIT
): Promise<{ allowed: boolean; remaining: number; reset: number }> {
  try {
    const redis = getRedis();
    const key = `ratelimit:${identifier}`;
    const now = Math.floor(Date.now() / 1000);
    const windowStart = now - window;

    // Use sorted set for sliding window
    const pipeline = redis.pipeline();
    pipeline.zremrangebyscore(key, '-inf', windowStart);
    pipeline.zadd(key, now, `${now}-${Math.random()}`);
    pipeline.zcard(key);
    pipeline.expire(key, window);

    const results = await pipeline.exec();
    const count = (results?.[2]?.[1] as number) ?? 0;

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      reset: now + window
    };
  } catch {
    // Fail open on Redis errors
    return { allowed: true, remaining: limit, reset: Date.now() + window };
  }
}

// Cache with stale-while-revalidate pattern
export async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number = TTL.IP_INFO
): Promise<T> {
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;

  const fresh = await fetcher();
  await cacheSet(key, fresh, ttl);
  return fresh;
}

// Increment counter
export async function incrCounter(key: string, by: number = 1): Promise<number> {
  try {
    const redis = getRedis();
    return await redis.incrby(key, by);
  } catch {
    return 0;
  }
}

// Pub/Sub for real-time updates
export async function publishEvent(channel: string, data: unknown): Promise<void> {
  try {
    const redis = getRedis();
    await redis.publish(channel, JSON.stringify(data));
  } catch (err) {
    console.error('[Redis] Publish failed:', err);
  }
}
