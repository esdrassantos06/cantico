import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { resetRateLimits } from "@/lib/security/rate-limit";
import { proxy } from "./proxy";

function post(
  path: string,
  headers: Record<string, string> = { "x-forwarded-for": "203.0.113.10" },
) {
  return new NextRequest(`http://localhost:3000${path}`, {
    method: "POST",
    headers,
  });
}

describe("proxy rate limit", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("bloqueia mutações após 60 pedidos por minuto do mesmo IP", async () => {
    for (let i = 0; i < 60; i += 1) {
      expect((await proxy(post("/eventos"))).status).not.toBe(429);
    }
    const blocked = await proxy(post("/eventos"));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toMatch(/^\d+$/);
  });

  it("isola o limite por IP", async () => {
    for (let i = 0; i < 60; i += 1) {
      await proxy(post("/eventos", { "x-forwarded-for": "203.0.113.10" }));
    }
    expect(
      (await proxy(post("/eventos", { "x-forwarded-for": "203.0.113.11" })))
        .status,
    ).not.toBe(429);
  });

  it("usa o IP do cabeçalho da Vercel antes dos restantes", async () => {
    for (let i = 0; i < 60; i += 1) {
      await proxy(
        post("/eventos", {
          "x-vercel-forwarded-for": "198.51.100.20",
          "x-forwarded-for": `203.0.113.${i}`,
        }),
      );
    }
    const blocked = await proxy(
      post("/eventos", {
        "x-vercel-forwarded-for": "198.51.100.20",
        "x-forwarded-for": "203.0.113.200",
      }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toMatch(/^\d+$/);
  });

  it("aplica limite mais apertado no aceite de convite", async () => {
    for (let i = 0; i < 20; i += 1) {
      expect((await proxy(post("/convite/token"))).status).not.toBe(429);
    }
    expect((await proxy(post("/convite/token"))).status).toBe(429);
  });

  it("não aplica o limite do proxy ao Better Auth", async () => {
    for (let i = 0; i < 70; i += 1) {
      expect((await proxy(post("/api/auth/sign-in/email"))).status).not.toBe(
        429,
      );
    }
  });
});
