import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  getClientIp,
  rateLimitErrorMessage,
  resetRateLimits,
} from "./rate-limit";

const rule = { windowMs: 10_000, max: 2 };

describe("rate limit", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("permite até ao máximo dentro da janela e bloqueia depois", () => {
    const start = 1_000;
    expect(checkRateLimit("k", rule, start).allowed).toBe(true);
    expect(checkRateLimit("k", rule, start + 100).allowed).toBe(true);
    const blocked = checkRateLimit("k", rule, start + 1_000);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.retryAfterSeconds).toBe(9);
    }
  });

  it("liberta o contador quando a janela expira", () => {
    const start = 1_000;
    checkRateLimit("k", rule, start);
    checkRateLimit("k", rule, start);
    expect(checkRateLimit("k", rule, start + 10_000).allowed).toBe(true);
  });

  it("isola contadores por chave", () => {
    checkRateLimit("a", rule, 1_000);
    checkRateLimit("a", rule, 1_000);
    expect(checkRateLimit("a", rule, 1_000).allowed).toBe(false);
    expect(checkRateLimit("b", rule, 1_000).allowed).toBe(true);
  });

  it("extrai o IP do primeiro valor de x-forwarded-for", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
    });
    expect(getClientIp(headers)).toBe("203.0.113.10");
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
