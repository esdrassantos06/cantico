import Redis from "ioredis";
import { parseServerEnv } from "@/lib/env";

const REDIS_COMMAND_TIMEOUT_MS = 300;
const REDIS_CONNECT_TIMEOUT_MS = 1_500;
const REDIS_RECONNECT_ATTEMPTS = 3;

declare global {
  var __canticoRedis: Redis | undefined;
}

function decodeRedisCa(raw: string): string {
  const trimmed = raw.trim();
  const candidate = trimmed.includes("BEGIN CERTIFICATE")
    ? trimmed.replace(/\\n/g, "\n")
    : Buffer.from(trimmed, "base64").toString("utf8");

  if (
    !candidate.includes("BEGIN CERTIFICATE") ||
    !candidate.includes("END CERTIFICATE")
  ) {
    throw new Error("REDIS_TLS_CA deve conter um certificado PEM em base64");
  }

  return `${candidate.trim()}\n`;
}

function createRedisClient(url: string, ca: string | undefined): Redis {
  return new Redis(url, {
    enableOfflineQueue: false,
    lazyConnect: true,
    connectTimeout: REDIS_CONNECT_TIMEOUT_MS,
    commandTimeout: REDIS_COMMAND_TIMEOUT_MS,
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    retryStrategy(times) {
      if (times > REDIS_RECONNECT_ATTEMPTS) return null;
      return Math.min(times * 250, 1_000);
    },
    tls: {
      rejectUnauthorized: true,
      ...(ca ? { ca: decodeRedisCa(ca) } : {}),
    },
  });
}

function getOrCreateClient(): Redis | null {
  const env = parseServerEnv();
  if (!env.REDIS_URL) return null;
  if (!globalThis.__canticoRedis) {
    const client = createRedisClient(env.REDIS_URL, env.REDIS_TLS_CA);
    client.on("error", (error) => {
      logRedisEvent("redis_error", error);
    });
    globalThis.__canticoRedis = client;
  }
  return globalThis.__canticoRedis;
}

export function logRedisEvent(
  event: string,
  error: unknown,
  context: Record<string, string | number> = {},
): void {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Erro desconhecido";
  console.error(
    JSON.stringify({
      level: "error",
      scope: "redis",
      event,
      message,
      ...context,
    }),
  );
}

export async function getRedisClient(): Promise<Redis | null> {
  let client: Redis;
  try {
    client = getOrCreateClient() as Redis;
  } catch (error) {
    logRedisEvent("redis_config_error", error);
    return null;
  }
  if (!client) return null;

  if (client.status === "wait") {
    try {
      await Promise.race([
        client.connect(),
        new Promise<never>((_, reject) => {
          setTimeout(
            () => reject(new Error("Tempo de ligação ao Redis excedido")),
            REDIS_CONNECT_TIMEOUT_MS,
          );
        }),
      ]);
    } catch (error) {
      logRedisEvent("redis_connect_error", error);
      return null;
    }
  }

  if (client.status !== "ready") return null;
  return client;
}

export async function resetRedisClient(): Promise<void> {
  const client = globalThis.__canticoRedis;
  globalThis.__canticoRedis = undefined;
  if (client) {
    try {
      await client.quit();
    } catch {
      client.disconnect();
    }
  }
}
