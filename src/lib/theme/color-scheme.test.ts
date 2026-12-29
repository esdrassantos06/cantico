import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("color-scheme do tema", () => {
  it("impede o Android Auto Dark de inverter as cores da aplicação", () => {
    const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    const layout = readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
    const globalError = readFileSync(
      path.join(root, "src/app/global-error.tsx"),
      "utf8",
    );

    expect(css).toMatch(/:root\s*\{[^}]*color-scheme:\s*only light;/);
    expect(css).toMatch(/\.dark\s*\{[^}]*color-scheme:\s*only dark;/);
    expect(layout).toContain("enableColorScheme={false}");
    expect(globalError).toContain("enableColorScheme={false}");
  });
});
