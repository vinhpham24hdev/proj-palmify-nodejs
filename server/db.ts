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

// Log database connection details for debugging
console.log('🔗 Database connection details:');
console.log(`  DATABASE_URL length: ${connectionString.length} characters`);
console.log(`  Contains 'supabase.com': ${connectionString.includes('supabase.com')}`);
console.log(`  Contains 'sslmode=': ${connectionString.includes('sslmode=')}`);
console.log(`  NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);

// Configure SSL based on connection string and environment
// Supabase connections require SSL, enable SSL for Supabase and production environments
const isSupabase = connectionString?.includes('supabase.com');
const hasSSLMode = connectionString?.includes('sslmode=');
const isProduction = process.env.NODE_ENV === 'production';
const isDocker = process.env.DOCKER === 'true' || !!process.env.KUBERNETES_SERVICE_HOST;

// Force SSL for cloud databases (Supabase, Railway, etc.) and Docker deployments
const sslConfig = isSupabase || hasSSLMode || isProduction || isDocker ? { rejectUnauthorized: false } : false;

console.log(`  SSL configuration: ${sslConfig ? 'enabled (rejectUnauthorized: false)' : 'disabled'}`);
console.log(`  Detection: Supabase=${isSupabase}, SSLMode=${hasSSLMode}, Production=${isProduction}, Docker=${isDocker}`);

export const pool = new Pool({ 
  connectionString,
  ssl: sslConfig
});

export const db = drizzle({ client: pool, schema });
