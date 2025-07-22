import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

// Use standard PostgreSQL connection (works with any PostgreSQL provider)
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL must be set. Please configure PostgreSQL database connection.",
  );
}

// Configure SSL based on connection string and environment
// Supabase connections require SSL, enable SSL for Supabase and production environments
const isSupabase = connectionString?.includes('supabase.com');
const sslConfig = isSupabase || process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false;

export const pool = new Pool({ 
  connectionString,
  ssl: sslConfig
});

export const db = drizzle({ client: pool, schema });
