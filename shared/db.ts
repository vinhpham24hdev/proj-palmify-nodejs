import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "process";

// Create the connection
const client = postgres(env.DATABASE_URL!);

// Export the db instance
export const db = drizzle(client);