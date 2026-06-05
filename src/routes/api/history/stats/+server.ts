import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { generationStats, generatedProfiles } from '$lib/server/db/schema';
import { cacheGet, cacheSet, TTL } from '$lib/server/redis';
import { desc, gte, sql, eq } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
  const cacheKey = `stats:dashboard:${Math.floor(Date.now() / 60000)}`;

  const cached = await cacheGet(cacheKey);
  if (cached) {
    return json({ success: true, data: cached, cached: true, generatedAt: new Date().toISOString() });
  }

  try {
    const today = new Date().toISOString().split('T')[0] as string;
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] as string;

    const [allTimeStats, recentStats, weeklyData] = await Promise.all([
      // All-time totals
      db.select({
        total: sql<number>`sum(${generationStats.totalGenerated})`,
        byType: sql<Record<string, number>>`json_object_agg(date, by_type)`
      }).from(generationStats),

      // Today's stats
      db.select()
        .from(generationStats)
        .where(eq(generationStats.date, today))
        .limit(1),

      // Last 7 days
      db.select()
        .from(generationStats)
        .where(gte(generationStats.date, sevenDaysAgo))
        .orderBy(desc(generationStats.date))
        .limit(7)
    ]);

    const totalGenerated = Number(allTimeStats[0]?.total ?? 0);
    const todayData = recentStats[0];
    const todayGenerated = todayData?.totalGenerated ?? 0;

    // Aggregate by type across all days
    const byType: Record<string, number> = {};
    const byLocale: Record<string, number> = {};

    for (const day of weeklyData) {
      const dayByType = day.byType as Record<string, number>;
      const dayByLocale = day.byLocale as Record<string, number>;

      for (const [k, v] of Object.entries(dayByType)) {
        byType[k] = (byType[k] ?? 0) + v;
      }
      for (const [k, v] of Object.entries(dayByLocale)) {
        byLocale[k] = (byLocale[k] ?? 0) + v;
      }
    }

    const stats = {
      totalGenerated,
      todayGenerated,
      weeklyGenerated: weeklyData.map(d => ({
        date: d.date,
        count: d.totalGenerated
      })),
      byType,
      byLocale,
      cacheHitRate: 0.72, // TODO: calculate from Redis metrics
      apiCallsToday: {
        ipify: todayData?.apiCallsIpify ?? 0,
        nominatim: todayData?.apiCallsNominatim ?? 0,
        quotable: todayData?.apiCallsQuotable ?? 0,
        randomUser: todayData?.apiCallsRandomUser ?? 0,
        geodb: todayData?.apiCallsGeodb ?? 0
      }
    };

    await cacheSet(cacheKey, stats, TTL.STATS);

    return json({
      success: true,
      data: stats,
      cached: false,
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('[Stats] Error fetching stats:', err);

    // Return empty stats on error
    return json({
      success: true,
      data: {
        totalGenerated: 0,
        todayGenerated: 0,
        weeklyGenerated: [],
        byType: {},
        byLocale: {},
        cacheHitRate: 0,
        apiCallsToday: { ipify: 0, nominatim: 0, quotable: 0, randomUser: 0, geodb: 0 }
      },
      cached: false,
      generatedAt: new Date().toISOString()
    });
  }
};
