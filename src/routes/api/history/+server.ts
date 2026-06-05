import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { generatedProfiles } from '$lib/server/db/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { z } from 'zod';

// GET /api/history - list session history
export const GET: RequestHandler = async ({ locals, url }) => {
  const { sessionId } = locals;
  const page = parseInt(url.searchParams.get('page') ?? '1', 10);
  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '20', 10), 100);
  const type = url.searchParams.get('type');
  const favoritedOnly = url.searchParams.get('favorited') === 'true';
  const offset = (page - 1) * limit;

  try {
    const conditions = [eq(generatedProfiles.sessionId, sessionId)];

    if (type) {
      const parsed = z.enum(['person', 'network', 'location', 'credit_card', 'company', 'vehicle', 'cryptocurrency', 'internet', 'full_profile']).safeParse(type);
      if (parsed.success) {
        conditions.push(eq(generatedProfiles.infoType, parsed.data));
      }
    }

    if (favoritedOnly) {
      conditions.push(eq(generatedProfiles.isFavorited, true));
    }

    const [entries, countResult] = await Promise.all([
      db.select()
        .from(generatedProfiles)
        .where(and(...conditions))
        .orderBy(desc(generatedProfiles.createdAt))
        .limit(limit)
        .offset(offset),

      db.select({ count: sql<number>`count(*)` })
        .from(generatedProfiles)
        .where(and(...conditions))
    ]);

    const total = countResult[0]?.count ?? 0;

    return json({
      success: true,
      data: entries,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('[History] GET error:', err);
    throw error(500, 'Failed to fetch history');
  }
};

// PATCH /api/history - update entry (favorite/tags)
export const PATCH: RequestHandler = async ({ request, locals }) => {
  const { sessionId } = locals;

  const schema = z.object({
    id: z.string().uuid(),
    isFavorited: z.boolean().optional(),
    tags: z.array(z.string()).optional()
  });

  let body: unknown;
  try { body = await request.json(); } catch { throw error(400, 'Invalid JSON'); }

  const parsed = schema.safeParse(body);
  if (!parsed.success) throw error(400, 'Invalid request body');

  const { id, isFavorited, tags } = parsed.data;
  const updates: Partial<typeof generatedProfiles.$inferInsert> = {};

  if (isFavorited !== undefined) updates.isFavorited = isFavorited;
  if (tags !== undefined) updates.tags = tags;
  updates.updatedAt = new Date();

  try {
    await db.update(generatedProfiles)
      .set(updates)
      .where(and(
        eq(generatedProfiles.id, id),
        eq(generatedProfiles.sessionId, sessionId)
      ));

    return json({ success: true, generatedAt: new Date().toISOString() });
  } catch (err) {
    console.error('[History] PATCH error:', err);
    throw error(500, 'Failed to update entry');
  }
};

// DELETE /api/history - delete entry or clear all
export const DELETE: RequestHandler = async ({ request, locals, url }) => {
  const { sessionId } = locals;
  const clearAll = url.searchParams.get('all') === 'true';

  if (clearAll) {
    try {
      await db.delete(generatedProfiles)
        .where(eq(generatedProfiles.sessionId, sessionId));
      return json({ success: true, deleted: 'all', generatedAt: new Date().toISOString() });
    } catch (err) {
      console.error('[History] DELETE all error:', err);
      throw error(500, 'Failed to clear history');
    }
  }

  const schema = z.object({ id: z.string().uuid() });
  let body: unknown;
  try { body = await request.json(); } catch { throw error(400, 'Invalid JSON'); }

  const parsed = schema.safeParse(body);
  if (!parsed.success) throw error(400, 'Invalid request body');

  try {
    await db.delete(generatedProfiles)
      .where(and(
        eq(generatedProfiles.id, parsed.data.id),
        eq(generatedProfiles.sessionId, sessionId)
      ));

    return json({ success: true, deleted: parsed.data.id, generatedAt: new Date().toISOString() });
  } catch (err) {
    console.error('[History] DELETE error:', err);
    throw error(500, 'Failed to delete entry');
  }
};
