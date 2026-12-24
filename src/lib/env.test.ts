import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv } from "./env";

describe("env validation", () => {
  it("valida variáveis de servidor válidas com padrões esperados", () => {
    const parsed = parseServerEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
      DATABASE_SSL: "true",
    });

    expect(parsed.APP_TIMEZONE).toBe("Europe/Lisbon");
    expect(parsed.DEFAULT_EVENT_TIME).toBe("10:00");
    expect(parsed.DATABASE_SSL).toBe(true);
  });

  it("rejeita DATABASE_URL inválida ou com protocolo incorreto", () => {
    expect(() =>
      parseServerEnv({
        DATABASE_URL: "mysql://user:pass@localhost:3306/db",
      }),
    ).toThrow();
  });

  it("rejeita DEFAULT_EVENT_TIME fora do formato HH:MM", () => {
    expect(() =>
      parseServerEnv({
        DATABASE_URL: "postgresql://user:pass@localhost:5432/cantico",
        DEFAULT_EVENT_TIME: "25:99",
      }),
    ).toThrow();
  });

  it("valida variáveis públicas com fallback seguro", () => {
    const pub = parsePublicEnv({});
    expect(pub.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(pub.NEXT_PUBLIC_APP_NAME).toBe("Cântico");
  });
});
