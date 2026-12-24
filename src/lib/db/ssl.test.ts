import { describe, expect, it } from "vitest";
import {
  createDatabaseSslConfig,
  stripSslModeFromUrl,
} from "./ssl";

const PEM =
  "-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----\n";

describe("database SSL config", () => {
  it("devolve false quando SSL está desativado", () => {
    expect(createDatabaseSslConfig(false)).toBe(false);
  });

  it("usa SSL estrito sem CA personalizada", () => {
    expect(createDatabaseSslConfig(true)).toEqual({ rejectUnauthorized: true });
  });

  it("aceita CA em base64", () => {
    const encoded = Buffer.from(PEM, "utf8").toString("base64");
    expect(createDatabaseSslConfig(true, encoded)).toEqual({
      ca: PEM,
      rejectUnauthorized: true,
    });
  });

  it("aceita CA em PEM com quebras de linha escapadas", () => {
    const escaped = PEM.trim().replace(/\n/g, "\\n");
    expect(createDatabaseSslConfig(true, escaped)).toEqual({
      ca: PEM,
      rejectUnauthorized: true,
    });
  });

  it("rejeita CA inválida", () => {
    expect(() => createDatabaseSslConfig(true, "nao-e-certificado")).toThrow();
  });

  it("permite desativar a verificação do certificado explicitamente", () => {
    expect(createDatabaseSslConfig(true, undefined, false)).toEqual({
      rejectUnauthorized: false,
    });
  });

  it("remove sslmode da URL para não sobrepor a configuração SSL explícita", () => {
    expect(
      stripSslModeFromUrl(
        "postgresql://user:pass@host:5432/db?sslmode=require&connect_timeout=5",
      ),
    ).toBe("postgresql://user:pass@host:5432/db?connect_timeout=5");
  });

  it("mantém ligações sem sslmode inalteradas", () => {
    expect(
      stripSslModeFromUrl("postgresql://user:pass@host:5432/db"),
    ).toBe("postgresql://user:pass@host:5432/db");
  });
});
