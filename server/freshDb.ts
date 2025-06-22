import { Pool } from 'pg';

// Create a fresh database connection that bypasses connection pool caching issues
let freshPool: Pool | null = null;

export function getFreshDbConnection(): Pool {
  if (!freshPool) {
    freshPool = new Pool({
      connectionString: process.env.SUPABASE_DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }
  return freshPool;
}

export async function closeFreshDbConnection(): Promise<void> {
  if (freshPool) {
    await freshPool.end();
    freshPool = null;
  }
}