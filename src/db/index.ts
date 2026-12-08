import { Pool as NeonPool } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool as PgPool } from 'pg';
import * as schema from './schema';

export type DbClient = PgDatabase<PgQueryResultHKT, typeof schema>;

const globalForDb = globalThis as unknown as {
  __lunaDb?: DbClient;
};

export function createDb(
  connectionString?: string,
  driver?: 'neon' | 'pg',
): DbClient {
  const url = connectionString ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  const resolvedDriver = driver ?? (process.env.DATABASE_DRIVER === 'pg' ? 'pg' : 'neon');

  if (resolvedDriver === 'pg') {
    const pool = new PgPool({ connectionString: url });
    return drizzlePg(pool, { schema });
  }

  const pool = new NeonPool({ connectionString: url });
  return drizzleNeon(pool, { schema });
}

export function getDb(): DbClient {
  if (!globalForDb.__lunaDb) {
    globalForDb.__lunaDb = createDb();
  }
  return globalForDb.__lunaDb;
}
