import { defineConfig } from "drizzle-kit";
import {
  createDatabaseSslConfig,
  stripSslModeFromUrl,
} from "./src/lib/db/ssl";

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://cantico:change_me_local_password@127.0.0.1:5432/cantico_dev";
const parsed = new URL(stripSslModeFromUrl(databaseUrl));

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 5432,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
    ssl: createDatabaseSslConfig(
      process.env.DATABASE_SSL === "true",
      process.env.DATABASE_SSL_CA,
      process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false",
    ),
  },
  verbose: true,
  strict: true,
});
