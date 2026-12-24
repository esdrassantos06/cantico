import { describe, expect, it } from "vitest";
import { sanitizeMeta } from "./logger";

describe("worker logger sanitization", () => {
  it("redige chaves sensíveis sem alterar metadados operacionais", () => {
    const clean = sanitizeMeta({
      timezone: "Europe/Lisbon",
      database_url: "postgresql://secret",
      vapid_private_key: "super-secret",
      batchSize: 50,
    });

    expect(clean).toEqual({
      timezone: "Europe/Lisbon",
      database_url: "[REDACTED]",
      vapid_private_key: "[REDACTED]",
      batchSize: 50,
    });
  });
});
