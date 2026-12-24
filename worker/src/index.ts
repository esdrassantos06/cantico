import { Pool } from "pg";
import { z } from "zod";
import { logWorker } from "./logger.js";

const workerEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (url) => url.startsWith("postgres://") || url.startsWith("postgresql://"),
    ),
  DATABASE_SSL: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  APP_TIMEZONE: z.string().min(1).default("Europe/Lisbon"),
  WORKER_BATCH_SIZE: z.coerce.number().int().min(1).max(200).default(50),
});

async function runWorkerTick(): Promise<void> {
  const env = workerEnvSchema.parse(process.env);
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_SSL ? { rejectUnauthorized: true } : false,
    max: 3,
    connectionTimeoutMillis: 5_000,
  });

  try {
    await pool.query("SELECT 1");
    logWorker("info", "Worker tick concluded (Phase 1 connectivity check)", {
      timezone: env.APP_TIMEZONE,
      batchSize: env.WORKER_BATCH_SIZE,
    });
  } finally {
    await pool.end();
  }
}

runWorkerTick().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : "Unknown worker error";
  logWorker("error", "Worker tick failed", { error: message });
  process.exitCode = 1;
});
