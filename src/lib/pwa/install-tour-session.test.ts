import { describe, expect, it } from "vitest";
import type { InstallProbe } from "./install-tutorial";
import { shouldWaitForInstallTour } from "./install-tour-session";

const IPHONE_SAFARI: InstallProbe = {
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  platformHint: "iPhone",
  maxTouchPoints: 5,
  standalone: false,
};

const DESKTOP_CHROME: InstallProbe = {
  userAgent:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  platformHint: "macOS",
  maxTouchPoints: 0,
  standalone: false,
};

describe("shouldWaitForInstallTour", () => {
  it("espera pelo tour de instalação no telemóvel antes dos primeiros passos", () => {
    expect(shouldWaitForInstallTour(IPHONE_SAFARI, false)).toBe(true);
    expect(shouldWaitForInstallTour(IPHONE_SAFARI, true)).toBe(false);
  });

  it("mostra os primeiros passos logo no computador ou quando já está instalado", () => {
    expect(shouldWaitForInstallTour(DESKTOP_CHROME, false)).toBe(false);
    expect(
      shouldWaitForInstallTour({ ...IPHONE_SAFARI, standalone: true }, false),
    ).toBe(false);
    expect(shouldWaitForInstallTour(null, false)).toBe(false);
  });
});
