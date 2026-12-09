import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

/* Standard Postgres via node-postgres (self-hosted container, ADR-0003
   under revision). Swapped from the Neon serverless driver when moving
   off Neon — see docs/03-architecture/ADR-0003-database.md. */

const globalForDb = globalThis as unknown as { __psPool?: Pool };

const pool =
  globalForDb.__psPool ??
  new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForDb.__psPool = pool;

export const db = drizzle(pool, { schema });
export { schema };
