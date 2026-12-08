import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://finora:finora_dev@localhost:5432/finora";

export const pool = new Pool({
  connectionString,
  options:
    "-c search_path=common,stocks,mutualfunds,fixedincome,commodities,analytics,public",
});

export const db = drizzle(pool, { schema });
export * from "./schema";
export { eq, and, or, desc, asc, sql, inArray, gte, lte } from "drizzle-orm";
