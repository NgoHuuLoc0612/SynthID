-- Drizzle ORM Migration: Initial Schema
-- Run: npm run db:push OR npm run db:migrate

DO $$ BEGIN
  CREATE TYPE "info_type" AS ENUM (
    'person', 'network', 'location', 'credit_card', 'company',
    'vehicle', 'cryptocurrency', 'internet', 'full_profile'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "locale" AS ENUM (
    'en_US', 'en_GB', 'de_DE', 'fr_FR', 'ja_JP', 'zh_CN',
    'pt_BR', 'es_ES', 'ru_RU', 'ko_KR', 'ar_SA', 'vi_VN'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "generated_profiles" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "session_id"  TEXT NOT NULL,
  "info_type"   info_type NOT NULL DEFAULT 'full_profile',
  "locale"      locale NOT NULL DEFAULT 'en_US',
  "data"        JSONB NOT NULL,
  "ip_address"  TEXT,
  "user_agent"  TEXT,
  "is_favorited" BOOLEAN NOT NULL DEFAULT false,
  "tags"        TEXT[] NOT NULL DEFAULT '{}',
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "api_cache" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "cache_key"   TEXT NOT NULL UNIQUE,
  "endpoint"    TEXT NOT NULL,
  "data"        JSONB NOT NULL,
  "hit_count"   INTEGER NOT NULL DEFAULT 0,
  "expires_at"  TIMESTAMPTZ NOT NULL,
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "generation_stats" (
  "id"                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "date"                   TEXT NOT NULL UNIQUE,
  "total_generated"        INTEGER NOT NULL DEFAULT 0,
  "by_type"                JSONB NOT NULL DEFAULT '{}',
  "by_locale"              JSONB NOT NULL DEFAULT '{}',
  "api_calls_ipify"        INTEGER NOT NULL DEFAULT 0,
  "api_calls_nominatim"    INTEGER NOT NULL DEFAULT 0,
  "api_calls_quotable"     INTEGER NOT NULL DEFAULT 0,
  "api_calls_random_user"  INTEGER NOT NULL DEFAULT 0,
  "api_calls_geodb"        INTEGER NOT NULL DEFAULT 0,
  "cache_hits"             INTEGER NOT NULL DEFAULT 0,
  "cache_misses"           INTEGER NOT NULL DEFAULT 0,
  "updated_at"             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "saved_templates" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "session_id"  TEXT NOT NULL,
  "name"        TEXT NOT NULL,
  "description" TEXT,
  "config"      JSONB NOT NULL,
  "is_public"   BOOLEAN NOT NULL DEFAULT false,
  "use_count"   INTEGER NOT NULL DEFAULT 0,
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS "session_idx"   ON "generated_profiles" ("session_id");
CREATE INDEX IF NOT EXISTS "type_idx"      ON "generated_profiles" ("info_type");
CREATE INDEX IF NOT EXISTS "created_idx"   ON "generated_profiles" ("created_at" DESC);
CREATE INDEX IF NOT EXISTS "fav_idx"       ON "generated_profiles" ("is_favorited");
CREATE INDEX IF NOT EXISTS "cache_key_idx" ON "api_cache" ("cache_key");
CREATE INDEX IF NOT EXISTS "expires_idx"   ON "api_cache" ("expires_at");
