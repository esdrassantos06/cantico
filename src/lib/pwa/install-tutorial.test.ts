import { describe, expect, it } from "vitest";
import {
  detectInstallContext,
  getInstallTourSteps,
  shouldShowInstallTour,
  type InstallProbe,
} from "./install-tutorial";

const IPHONE_SAFARI: InstallProbe = {
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  platformHint: "iPhone",
  maxTouchPoints: 5,
  standalone: false,
};

const IPHONE_CHROME: InstallProbe = {
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1",
  platformHint: "iPhone",
  maxTouchPoints: 5,
  standalone: false,
};

const ANDROID_CHROME: InstallProbe = {
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
  platformHint: "Android",
  maxTouchPoints: 5,
  standalone: false,
};

const ANDROID_SAMSUNG: InstallProbe = {
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36",
  platformHint: "Android",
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

const IPAD_DESKTOP_UA: InstallProbe = {
  userAgent:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  platformHint: "macOS",
  maxTouchPoints: 5,
  standalone: false,
};

describe("detectInstallContext", () => {
  it("distingue Safari de outros navegadores no iPhone", () => {
    expect(detectInstallContext(IPHONE_SAFARI)).toEqual({
      platform: "ios",
      browser: "safari",
      standalone: false,
    });
    expect(detectInstallContext(IPHONE_CHROME)).toEqual({
      platform: "ios",
      browser: "other",
      standalone: false,
    });
  });

  it("reconhece Android, outros navegadores no Android e iPad em modo desktop", () => {
    expect(detectInstallContext(ANDROID_CHROME)).toEqual({
      platform: "android",
      browser: "chrome",
      standalone: false,
    });
    expect(detectInstallContext(ANDROID_SAMSUNG).browser).toBe("other");
    expect(detectInstallContext(IPAD_DESKTOP_UA).platform).toBe("ios");
  });

  it("marca computadores como desktop", () => {
    expect(detectInstallContext(DESKTOP_CHROME)).toEqual({
      platform: "desktop",
      browser: "chrome",
      standalone: false,
    });
  });
});

describe("shouldShowInstallTour", () => {
  it("mostra só no telemóvel e fora do modo instalado", () => {
    expect(shouldShowInstallTour(detectInstallContext(IPHONE_SAFARI))).toBe(
      true,
    );
    expect(shouldShowInstallTour(detectInstallContext(ANDROID_CHROME))).toBe(
      true,
    );
    expect(shouldShowInstallTour(detectInstallContext(DESKTOP_CHROME))).toBe(
      false,
    );
    expect(
      shouldShowInstallTour(
        detectInstallContext({ ...IPHONE_SAFARI, standalone: true }),
      ),
    ).toBe(false);
    expect(
      shouldShowInstallTour(
        detectInstallContext({ ...ANDROID_CHROME, standalone: true }),
      ),
    ).toBe(false);
  });
});

describe("getInstallTourSteps", () => {
  it("guia a instalação pelo Safari no iPhone", () => {
    const steps = getInstallTourSteps(detectInstallContext(IPHONE_SAFARI));

    expect(steps.map((step) => step.id)).toEqual([
      "ios-share",
      "ios-add-to-home",
      "ios-confirm-add",
      "ios-open-app",
    ]);
    expect(steps[0]?.title).toBe("Toque em Partilhar");
    expect(steps[1]?.title).toBe("Escolha Adicionar à Ecrã de Início");
    expect(steps[3]?.title).toBe("Abra o Cântico pelo ícone");
  });

  it("pede para abrir no Safari quando o iPhone está noutro navegador", () => {
    const steps = getInstallTourSteps(detectInstallContext(IPHONE_CHROME));

    expect(steps[0]?.id).toBe("ios-open-safari");
    expect(steps[0]?.title).toBe("Abra o Cântico no Safari");
    expect(steps.map((step) => step.id)).toContain("ios-share");
  });

  it("guia a instalação pelo Chrome no Android", () => {
    const chromeSteps = getInstallTourSteps(
      detectInstallContext(ANDROID_CHROME),
    );

    expect(chromeSteps.map((step) => step.id)).toEqual([
      "android-chrome-menu",
      "android-install-app",
      "android-confirm-install",
      "android-open-app",
    ]);
    expect(chromeSteps[1]?.title).toBe("Escolha Instalar aplicativo");
  });

  it("pede para abrir no Chrome quando o Android está noutro navegador", () => {
    const otherSteps = getInstallTourSteps(
      detectInstallContext(ANDROID_SAMSUNG),
    );

    expect(otherSteps.map((step) => step.id)).toEqual([
      "android-open-chrome",
      "android-chrome-menu",
      "android-install-app",
      "android-confirm-install",
      "android-open-app",
    ]);
    expect(otherSteps[0]?.title).toBe("Abra o Cântico no Chrome");
    expect(otherSteps.map((step) => step.id)).not.toContain(
      "android-samsung-menu",
    );
  });

  it("não mostra passos no computador", () => {
    expect(getInstallTourSteps(detectInstallContext(DESKTOP_CHROME))).toEqual(
      [],
    );
  });
});
