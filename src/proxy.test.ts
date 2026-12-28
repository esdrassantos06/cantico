import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { resetRateLimits } from "@/lib/security/rate-limit";
import { proxy } from "./proxy";

function post(path: string, ip = "203.0.113.10") {
  return new NextRequest(`http://localhost:3000${path}`, {
    method: "POST",
    headers: { "x-forwarded-for": ip },
  });
}

describe("proxy rate limit", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("bloqueia mutações após 60 pedidos por minuto do mesmo IP", () => {
    for (let i = 0; i < 60; i += 1) {
      expect(proxy(post("/eventos")).status).not.toBe(429);
    }
    const blocked = proxy(post("/eventos"));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toMatch(/^\d+$/);
  });

  it("isola o limite por IP", () => {
    for (let i = 0; i < 60; i += 1) proxy(post("/eventos", "203.0.113.10"));
    expect(proxy(post("/eventos", "203.0.113.11")).status).not.toBe(429);
  });

  it("aplica limite mais apertado no aceite de convite", () => {
    for (let i = 0; i < 20; i += 1) {
      expect(proxy(post("/convite/token")).status).not.toBe(429);
    }
    expect(proxy(post("/convite/token")).status).toBe(429);
  });

  it("não aplica o limite do proxy ao Better Auth", () => {
    for (let i = 0; i < 70; i += 1) {
      expect(proxy(post("/api/auth/sign-in/email")).status).not.toBe(429);
    }
  });
});
