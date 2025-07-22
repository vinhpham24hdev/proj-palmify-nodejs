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
// Most cloud databases require SSL (Supabase, Railway, Neon, PlanetScale, etc.)
const isSupabase = connectionString?.includes('supabase.com');
const isRailway = connectionString?.includes('railway.app');
const isNeon = connectionString?.includes('neon.tech');
const isPlanetScale = connectionString?.includes('planetscale.com');
const hasSSLMode = connectionString?.includes('sslmode=');
const isProduction = process.env.NODE_ENV === 'production';
const isDocker = process.env.DOCKER === 'true' || !!process.env.KUBERNETES_SERVICE_HOST;
const isLocalhost = connectionString?.includes('localhost') || connectionString?.includes('127.0.0.1');
const isCloudDatabase = isSupabase || isRailway || isNeon || isPlanetScale;

// Only enable SSL for known cloud databases or when explicitly specified
// Disable SSL for localhost and unknown databases in Docker to avoid connection issues
let sslConfig: boolean | { rejectUnauthorized: boolean } = false;

if (hasSSLMode) {
  // Explicit SSL mode specified in connection string
  sslConfig = { rejectUnauthorized: false };
} else if (isCloudDatabase) {
  // Known cloud database providers require SSL
  sslConfig = { rejectUnauthorized: false };
} else if (isLocalhost) {
  // Localhost connections typically don't use SSL
  sslConfig = false;
} else if (isDocker && connectionString.length < 80) {
  // Docker with short connection string (likely local/test DB) - try without SSL first
  sslConfig = false;
}

console.log(`  SSL configuration: ${sslConfig ? 'enabled (rejectUnauthorized: false)' : 'disabled'}`);
console.log(`  Detection: Cloud=${isCloudDatabase}, SSLMode=${hasSSLMode}, Localhost=${isLocalhost}, Docker=${isDocker}`);

export const pool = new Pool({ 
  connectionString,
  ssl: sslConfig
});

export const db = drizzle({ client: pool, schema });
