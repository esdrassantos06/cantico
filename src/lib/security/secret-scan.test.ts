import { describe, expect, it } from "vitest";
import { scanTextForSecrets } from "./secret-scan";

const privateKeyHeader = ["-----BEGIN ", "PRIVATE KEY-----"].join("");
const authSecretLine = [
  "BETTER_AUTH_SECRET=",
  "abcdefghijklmnopqrstuvwxyz123456",
].join("");
const dbLine = [
  "postgresql://user:",
  "supersecret123",
  "@db.internal:5432/app",
].join("");

describe("secret scan", () => {
  it("deteta chaves privadas e segredos reais", () => {
    expect(
      scanTextForSecrets(`${privateKeyHeader}\nabc`).length,
    ).toBeGreaterThan(0);
    expect(scanTextForSecrets(authSecretLine).length).toBeGreaterThan(0);
    expect(scanTextForSecrets(dbLine).length).toBeGreaterThan(0);
  });

  it("ignora placeholders e valores vazios", () => {
    expect(
      scanTextForSecrets(
        "BETTER_AUTH_SECRET=replace_with_random_32_byte_base64_secret\nBREVO_API_KEY=\nDATABASE_URL=postgresql://louvor:change_me_local_password@127.0.0.1:5432/louvor_dev",
      ),
    ).toEqual([]);
  });
});
