import { createHash } from "node:crypto";
import { getRedisClient, logRedisEvent } from "./redis";

export type RateLimitRule = {
  windowMs: number;
  max: number;
};

export type RateLimitResult =
  | { allowed: true; remaining: number; resetAt: number }
  | { allowed: false; retryAfterSeconds: number };

export type RateLimitConsumeResult = {
  allowed: boolean;
  retryAfterSeconds: number | null;
};

export const RATE_LIMIT_RULES = {
  serverAction: { windowMs: 60_000, max: 60 },
  inviteAccept: { windowMs: 10 * 60_000, max: 20 },
  passwordResetPage: { windowMs: 60_000, max: 30 },
  passwordResetEmail: { windowMs: 60_000, max: 1 },
  repertoireExport: { windowMs: 10 * 60_000, max: 10 },
  repertoireImportCsv: { windowMs: 10 * 60_000, max: 10 },
  repertoirePrint: { windowMs: 60_000, max: 30 },
  memberInviteLinkCreate: { windowMs: 10 * 60_000, max: 20 },
  memberInviteLinkAccept: { windowMs: 10 * 60_000, max: 20 },
} as const satisfies Record<string, RateLimitRule>;

export const RATE_LIMIT_LUA_SCRIPT = `
local current = redis.call("INCR", KEYS[1])
local ttl = redis.call("PTTL", KEYS[1])
if ttl < 0 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { current, ttl }
`;

type Bucket = { count: number; resetAt: number };

const MAX_BUCKETS = 5_000;
const buckets = new Map<string, Bucket>();

function pruneExpired(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function consumeMemory(
  key: string,
  rule: RateLimitRule,
  now: number = Date.now(),
): RateLimitResult {
  if (buckets.size >= MAX_BUCKETS) {
    pruneExpired(now);
    if (buckets.size >= MAX_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
  }

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    const resetAt = now + rule.windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, rule.max - 1), resetAt };
  }

  if (current.count >= rule.max) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((current.resetAt - now) / 1000),
      ),
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, rule.max - current.count),
    resetAt: current.resetAt,
  };
}

export function hashRateLimitKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function buildRateLimitRedisKey(
  key: string,
  prefix?: string,
): string {
  const envPrefix = process.env.REDIS_KEY_PREFIX?.trim();
  const resolvedPrefix =
    prefix ??
    (envPrefix && /^[A-Za-z0-9:_-]+$/.test(envPrefix)
      ? envPrefix
      : "cantico:rate-limit");
  return `${resolvedPrefix}:${hashRateLimitKey(key)}`;
}

function parseScriptResult(raw: unknown): {
  count: number;
  ttlMs: number;
} | null {
  if (!Array.isArray(raw) || raw.length < 2) return null;
  const count = Number(raw[0]);
  const ttlMs = Number(raw[1]);
  if (!Number.isFinite(count) || !Number.isFinite(ttlMs)) return null;
  return { count, ttlMs: Math.max(0, ttlMs) };
}

/**
 * Limite distribuído em Redis (janela fixa atómica com Lua). Se o Redis não
 * estiver configurado, falhar ou exceder o timeout, cai no limitador em memória.
 */
export async function consumeRateLimit(
  key: string,
  rule: RateLimitRule,
  now: number = Date.now(),
): Promise<RateLimitConsumeResult> {
  try {
    const client = await getRedisClient();
    if (client) {
      const raw = await client.eval(
        RATE_LIMIT_LUA_SCRIPT,
        1,
        buildRateLimitRedisKey(key),
        String(rule.windowMs),
        String(rule.max),
      );
      const result = parseScriptResult(raw);
      if (result) {
        if (result.count <= rule.max) {
          return { allowed: true, retryAfterSeconds: null };
        }
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil(result.ttlMs / 1000)),
        };
      }
      logRedisEvent("redis_invalid_response", "Resposta Lua inválida", {
        operation: "rate_limit",
      });
    }
  } catch (error) {
    logRedisEvent("redis_command_error", error, {
      operation: "rate_limit",
      fallback: "memory",
    });
  }

  const fallback = consumeMemory(key, rule, now);
  return fallback.allowed
    ? { allowed: true, retryAfterSeconds: null }
    : { allowed: false, retryAfterSeconds: fallback.retryAfterSeconds };
}

export async function checkRateLimit(
  key: string,
  rule: RateLimitRule,
  now: number = Date.now(),
): Promise<RateLimitResult> {
  try {
    const client = await getRedisClient();
    if (client) {
      const raw = await client.eval(
        RATE_LIMIT_LUA_SCRIPT,
        1,
        buildRateLimitRedisKey(key),
        String(rule.windowMs),
        String(rule.max),
      );
      const result = parseScriptResult(raw);
      if (result) {
        if (result.count <= rule.max) {
          return {
            allowed: true,
            remaining: Math.max(0, rule.max - result.count),
            resetAt: now + Math.max(0, result.ttlMs),
          };
        }
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil(result.ttlMs / 1000)),
        };
      }
      logRedisEvent("redis_invalid_response", "Resposta Lua inválida", {
        operation: "rate_limit",
      });
    }
  } catch (error) {
    logRedisEvent("redis_command_error", error, {
      operation: "rate_limit",
      fallback: "memory",
    });
  }

  return consumeMemory(key, rule, now);
}

export function resetRateLimits(): void {
  buckets.clear();
}

export function getClientIp(headers: Headers): string {
  for (const name of ["x-vercel-forwarded-for", "x-forwarded-for", "x-real-ip"]) {
    const value = headers.get(name);
    if (!value) continue;
    const candidate = value.split(",")[0]?.trim();
    if (candidate) return candidate;
  }
  return headers.get("cf-connecting-ip")?.trim() || "unknown";
}

export function rateLimitErrorMessage(retryAfterSeconds: number): string {
  const unit = retryAfterSeconds === 1 ? "segundo" : "segundos";
  return `Muitas tentativas. Tente novamente em ${retryAfterSeconds} ${unit}.`;
}
