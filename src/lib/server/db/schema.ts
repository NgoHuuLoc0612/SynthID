import {
  pgTable,
  text,
  timestamp,
  uuid,
  jsonb,
  integer,
  boolean,
  index,
  pgEnum
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const infoTypeEnum = pgEnum('info_type', [
  'person',
  'network',
  'location',
  'credit_card',
  'company',
  'vehicle',
  'cryptocurrency',
  'internet',
  'full_profile'
]);

export const localeEnum = pgEnum('locale', [
  'en_US',
  'en_GB',
  'de_DE',
  'fr_FR',
  'ja_JP',
  'zh_CN',
  'pt_BR',
  'es_ES',
  'ru_RU',
  'ko_KR',
  'ar_SA',
  'vi_VN'
]);

// Generated profiles history
export const generatedProfiles = pgTable(
  'generated_profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: text('session_id').notNull(),
    infoType: infoTypeEnum('info_type').notNull().default('full_profile'),
    locale: localeEnum('locale').notNull().default('en_US'),
    data: jsonb('data').notNull().$type<Record<string, unknown>>(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    isFavorited: boolean('is_favorited').notNull().default(false),
    tags: text('tags').array().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    sessionIdx: index('session_idx').on(table.sessionId),
    typeIdx: index('type_idx').on(table.infoType),
    createdIdx: index('created_idx').on(table.createdAt),
    favIdx: index('fav_idx').on(table.isFavorited)
  })
);

// API cache metadata
export const apiCache = pgTable(
  'api_cache',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cacheKey: text('cache_key').notNull().unique(),
    endpoint: text('endpoint').notNull(),
    data: jsonb('data').notNull().$type<Record<string, unknown>>(),
    hitCount: integer('hit_count').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    cacheKeyIdx: index('cache_key_idx').on(table.cacheKey),
    expiresIdx: index('expires_idx').on(table.expiresAt)
  })
);

// Generation statistics
export const generationStats = pgTable('generation_stats', {
  id: uuid('id').primaryKey().defaultRandom(),
  date: text('date').notNull().unique(), // YYYY-MM-DD
  totalGenerated: integer('total_generated').notNull().default(0),
  byType: jsonb('by_type').notNull().$type<Record<string, number>>().default({}),
  byLocale: jsonb('by_locale').notNull().$type<Record<string, number>>().default({}),
  apiCallsIpify: integer('api_calls_ipify').notNull().default(0),
  apiCallsNominatim: integer('api_calls_nominatim').notNull().default(0),
  apiCallsQuotable: integer('api_calls_quotable').notNull().default(0),
  apiCallsRandomUser: integer('api_calls_random_user').notNull().default(0),
  apiCallsGeodb: integer('api_calls_geodb').notNull().default(0),
  cacheHits: integer('cache_hits').notNull().default(0),
  cacheMisses: integer('cache_misses').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

// Saved templates (user-defined generation configs)
export const savedTemplates = pgTable('saved_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: text('session_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  config: jsonb('config').notNull().$type<Record<string, unknown>>(),
  isPublic: boolean('is_public').notNull().default(false),
  useCount: integer('use_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

// Relations
export const profilesRelations = relations(generatedProfiles, () => ({}));
export const cacheRelations = relations(apiCache, () => ({}));
export const statsRelations = relations(generationStats, () => ({}));
export const templatesRelations = relations(savedTemplates, () => ({}));

// Types
export type GeneratedProfile = typeof generatedProfiles.$inferSelect;
export type NewGeneratedProfile = typeof generatedProfiles.$inferInsert;
export type ApiCacheRecord = typeof apiCache.$inferSelect;
export type GenerationStat = typeof generationStats.$inferSelect;
export type SavedTemplate = typeof savedTemplates.$inferSelect;
export type InfoType = (typeof infoTypeEnum.enumValues)[number];
export type Locale = (typeof localeEnum.enumValues)[number];
