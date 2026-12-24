import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { parseServerEnv } from "@/lib/env";
import * as schema from "./schema";
import {
  createDatabaseSslConfig,
  stripSslModeFromUrl,
} from "./ssl";

declare global {
  var __canticoPgPool: Pool | undefined;
}

function createPool(): Pool {
  const env = parseServerEnv();

  return new Pool({
    connectionString: stripSslModeFromUrl(env.DATABASE_URL),
    ssl: createDatabaseSslConfig(
      env.DATABASE_SSL,
      env.DATABASE_SSL_CA,
      env.DATABASE_SSL_REJECT_UNAUTHORIZED,
    ),
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function getPool(): Pool {
  if (!globalThis.__canticoPgPool) {
    globalThis.__canticoPgPool = createPool();
  }
  return globalThis.__canticoPgPool;
}

export function getDb() {
  return drizzle(getPool(), { schema });
}
