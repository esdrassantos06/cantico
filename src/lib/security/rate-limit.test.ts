import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getRedisClient: vi.fn(),
  logRedisEvent: vi.fn(),
}));

vi.mock("./redis", () => ({
  getRedisClient: mocks.getRedisClient,
  logRedisEvent: mocks.logRedisEvent,
}));

import {
  RATE_LIMIT_LUA_SCRIPT,
  buildRateLimitRedisKey,
  checkRateLimit,
  consumeRateLimit,
  getClientIp,
  rateLimitErrorMessage,
  resetRateLimits,
} from "./rate-limit";

const rule = { windowMs: 10_000, max: 2 };

function createFakeClient() {
  let count = 0;
  let ttlMs = -1;
  return {
    eval: vi.fn(async (...args: unknown[]) => {
      count += 1;
      if (ttlMs < 0) ttlMs = Number(args[3]);
      return [count, ttlMs];
    }),
  };
}

describe("rate limit", () => {
  beforeEach(() => {
    resetRateLimits();
    mocks.getRedisClient.mockReset();
    mocks.logRedisEvent.mockReset();
    mocks.getRedisClient.mockResolvedValue(null);
  });

  it("usa um script Lua atómico com INCR, PEXPIRE e PTTL", () => {
    expect(RATE_LIMIT_LUA_SCRIPT).toContain('redis.call("INCR"');
    expect(RATE_LIMIT_LUA_SCRIPT).toContain('redis.call("PEXPIRE"');
    expect(RATE_LIMIT_LUA_SCRIPT).toContain('redis.call("PTTL"');
  });

  it("permite até ao máximo dentro da janela e bloqueia depois no fallback", async () => {
    const start = 1_000;
    expect((await checkRateLimit("k", rule, start)).allowed).toBe(true);
    expect((await checkRateLimit("k", rule, start + 100)).allowed).toBe(true);
    const blocked = await checkRateLimit("k", rule, start + 1_000);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.retryAfterSeconds).toBe(9);
    }
  });

  it("liberta o contador quando a janela expira", async () => {
    const start = 1_000;
    await checkRateLimit("k", rule, start);
    await checkRateLimit("k", rule, start);
    expect((await checkRateLimit("k", rule, start + 10_000)).allowed).toBe(
      true,
    );
  });

  it("isola contadores por chave", async () => {
    await checkRateLimit("a", rule, 1_000);
    await checkRateLimit("a", rule, 1_000);
    expect((await checkRateLimit("a", rule, 1_000)).allowed).toBe(false);
    expect((await checkRateLimit("b", rule, 1_000)).allowed).toBe(true);
  });

  it("aplica o contador partilhado no Redis e calcula Retry-After pelo PTTL", async () => {
    const client = createFakeClient();
    mocks.getRedisClient.mockResolvedValue(client);
    const first = await checkRateLimit("redis-key", rule, 1_000);
    const second = await checkRateLimit("redis-key", rule, 1_100);
    const third = await checkRateLimit("redis-key", rule, 1_200);

    expect(first).toMatchObject({ allowed: true, remaining: 1 });
    expect(second).toMatchObject({ allowed: true, remaining: 0 });
    expect(third).toEqual({ allowed: false, retryAfterSeconds: 10 });
    expect(client.eval).toHaveBeenCalledTimes(3);
    expect(client.eval.mock.calls[0]?.[0]).toBe(RATE_LIMIT_LUA_SCRIPT);
    expect(client.eval.mock.calls[0]?.[3]).toBe("10000");
    expect(client.eval.mock.calls[0]?.[4]).toBe("2");
  });

  it("consume para o Better Auth usa a mesma operação atómica", async () => {
    const client = createFakeClient();
    mocks.getRedisClient.mockResolvedValue(client);
    expect(
      await consumeRateLimit("auth-key", { windowMs: 10_000, max: 1 }),
    ).toEqual({ allowed: true, retryAfterSeconds: null });
    expect(
      await consumeRateLimit("auth-key", { windowMs: 10_000, max: 1 }),
    ).toEqual({ allowed: false, retryAfterSeconds: 10 });
  });

  it("faz fallback em memória quando o Redis falha ou excede o timeout", async () => {
    mocks.getRedisClient.mockRejectedValue(new Error("connect timeout"));

    expect((await checkRateLimit("segredo-ip", rule, 1_000)).allowed).toBe(
      true,
    );
    expect((await checkRateLimit("segredo-ip", rule, 1_000)).allowed).toBe(
      true,
    );
    expect((await checkRateLimit("segredo-ip", rule, 1_000)).allowed).toBe(
      false,
    );
    expect(mocks.logRedisEvent).toHaveBeenCalledWith(
      "redis_command_error",
      expect.any(Error),
      expect.objectContaining({ fallback: "memory" }),
    );
    expect(JSON.stringify(mocks.logRedisEvent.mock.calls)).not.toContain(
      "segredo-ip",
    );
  });

  it("faz fallback quando o comando Redis rejeita", async () => {
    mocks.getRedisClient.mockResolvedValue({
      eval: vi.fn().mockRejectedValue(new Error("Command timed out")),
    });
    expect((await checkRateLimit("timeout", rule, 1_000)).allowed).toBe(true);
    expect(mocks.logRedisEvent).toHaveBeenCalled();
  });

  it("gera chaves Redis com prefixo e hash sem expor o IP", () => {
    const key = buildRateLimitRedisKey(
      "proxy:POST:/eventos:203.0.113.10",
      "cantico:test",
    );
    expect(key).toMatch(/^cantico:test:[a-f0-9]{64}$/);
    expect(key).not.toContain("203.0.113.10");
  });

  it("prefere x-vercel-forwarded-for, depois x-forwarded-for e x-real-ip", () => {
    expect(
      getClientIp(
        new Headers({
          "x-vercel-forwarded-for": "198.51.100.7, 10.0.0.1",
          "x-forwarded-for": "203.0.113.10",
          "x-real-ip": "192.0.2.4",
        }),
      ),
    ).toBe("198.51.100.7");
    expect(
      getClientIp(
        new Headers({
          "x-forwarded-for": "203.0.113.10, 10.0.0.1",
          "x-real-ip": "192.0.2.4",
        }),
      ),
    ).toBe("203.0.113.10");
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe(
      "198.51.100.7",
    );
    expect(getClientIp(new Headers())).toBe("unknown");
  });

  it("formata a mensagem de erro com singular e plural", () => {
    expect(rateLimitErrorMessage(1)).toContain("1 segundo.");
    expect(rateLimitErrorMessage(5)).toContain("5 segundos.");
  });
});
