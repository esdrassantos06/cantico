import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("PWA manifest", () => {
  it("define modo standalone, escopo raiz e ícones obrigatórios", () => {
    const data = manifest();
    expect(data.display).toBe("standalone");
    expect(data.start_url).toBe("/");
    expect(data.scope).toBe("/");
    expect(data.icons?.length).toBeGreaterThanOrEqual(2);
  });
});
