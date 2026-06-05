import type { Config } from 'drizzle-kit';
import { env } from '$env/dynamic/private';

export default {
  schema: './src/lib/server/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env['DATABASE_URL'] ?? ''
  },
  verbose: true,
  strict: true
} satisfies Config;
