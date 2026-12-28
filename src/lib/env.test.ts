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

  it("aceita DATABASE_SSL_CA para CA privada em base64", () => {
    const parsed = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
      DATABASE_SSL: "true",
      DATABASE_SSL_CA: "Y2VydGlmaWNhZG8=",
    });

    expect(parsed.DATABASE_SSL_CA).toBe("Y2VydGlmaWNhZG8=");
  });

  it("mantém verificação de certificado ativa por defeito", () => {
    const strict = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
      DATABASE_SSL: "true",
    });
    const relaxed = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
      DATABASE_SSL: "true",
      DATABASE_SSL_REJECT_UNAUTHORIZED: "false",
    });

    expect(strict.DATABASE_SSL_REJECT_UNAUTHORIZED).toBe(true);
    expect(relaxed.DATABASE_SSL_REJECT_UNAUTHORIZED).toBe(false);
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

  it("aceita Redis apenas com TLS e valida o prefixo das chaves", () => {
    const parsed = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
      REDIS_URL: "rediss://:secret@redis.internal:6379",
      REDIS_KEY_PREFIX: "cantico:prod",
    });
    expect(parsed.REDIS_URL).toBe("rediss://:secret@redis.internal:6379");
    expect(parsed.REDIS_KEY_PREFIX).toBe("cantico:prod");

    expect(() =>
      parseServerEnv({
        DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
        REDIS_URL: "redis://redis.internal:6379",
      }),
    ).toThrow(/rediss/);
    expect(() =>
      parseServerEnv({
        DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
        REDIS_KEY_PREFIX: "prefixo com espacos",
      }),
    ).toThrow();
  });

  it("define retenções por omissão e permite configurar", () => {
    const defaults = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
    });
    expect(defaults.NOTIFICATION_RETENTION_DAYS).toBe(90);
    expect(defaults.AUDIT_RETENTION_DAYS).toBe(365);
    const custom = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
      NOTIFICATION_RETENTION_DAYS: "30",
      AUDIT_RETENTION_DAYS: "730",
    });
    expect(custom.NOTIFICATION_RETENTION_DAYS).toBe(30);
    expect(custom.AUDIT_RETENTION_DAYS).toBe(730);
  });

  it("só permite alterar BREVO_API_URL em produção com flag explícita", () => {
    const base = {
      DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
      NODE_ENV: "production",
      BREVO_API_URL: "http://127.0.0.1:4010/v3/smtp/email",
    };
    expect(() => parseServerEnv(base)).toThrow(/BREVO_API_URL/);
    expect(() =>
      parseServerEnv({
        ...base,
        BREVO_API_URL_ALLOW_OVERRIDE: "false",
      }),
    ).toThrow(/BREVO_API_URL/);
    expect(
      parseServerEnv({
        ...base,
        BREVO_API_URL_ALLOW_OVERRIDE: "true",
      }).BREVO_API_URL,
    ).toBe("http://127.0.0.1:4010/v3/smtp/email");
    expect(
      parseServerEnv({
        DATABASE_URL: "postgresql://user:pass@db.internal:5432/cantico",
        NODE_ENV: "test",
        BREVO_API_URL: "http://127.0.0.1:4010/v3/smtp/email",
      }).BREVO_API_URL,
    ).toBe("http://127.0.0.1:4010/v3/smtp/email");
  });

  it("valida variáveis públicas com fallback seguro", () => {
    const pub = parsePublicEnv({});
    expect(pub.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(pub.NEXT_PUBLIC_APP_NAME).toBe("Cântico");
  });
});
