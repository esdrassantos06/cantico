export type RateLimitRule = {
  windowMs: number;
  max: number;
};

export type RateLimitResult =
  | { allowed: true; remaining: number; resetAt: number }
  | { allowed: false; retryAfterSeconds: number };

export const RATE_LIMIT_RULES = {
  serverAction: { windowMs: 60_000, max: 60 },
  inviteAccept: { windowMs: 10 * 60_000, max: 20 },
  passwordResetPage: { windowMs: 60_000, max: 30 },
  passwordResetEmail: { windowMs: 60_000, max: 1 },
} as const satisfies Record<string, RateLimitRule>;

type Bucket = { count: number; resetAt: number };

const MAX_BUCKETS = 5_000;
const buckets = new Map<string, Bucket>();

function pruneExpired(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Contador em memória por instância (fixed window). Em serverless o estado não é
 * partilhado entre instâncias, mas trava abusos simples dentro de cada processo.
 */
export function checkRateLimit(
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

export function resetRateLimits(): void {
  buckets.clear();
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const fromForwarded = forwarded?.split(",")[0]?.trim();
  if (fromForwarded) return fromForwarded;
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

export function rateLimitErrorMessage(retryAfterSeconds: number): string {
  const unit = retryAfterSeconds === 1 ? "segundo" : "segundos";
  return `Muitas tentativas. Tente novamente em ${retryAfterSeconds} ${unit}.`;
}
