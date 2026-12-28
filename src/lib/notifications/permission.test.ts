import { describe, expect, it } from "vitest";
import {
  getNotificationPermissionMeta,
  getReminderBannerCopy,
  shouldHideReminderBanner,
  shouldResetPushSubscription,
} from "./permission";

describe("getNotificationPermissionMeta", () => {
  it("mostra Autorizada quando a permissão foi concedida", () => {
    expect(getNotificationPermissionMeta("granted")).toEqual({
      label: "Autorizada",
      tone: "success",
    });
  });

  it("distingue permissão negada, não solicitada e indisponível", () => {
    expect(getNotificationPermissionMeta("denied")).toEqual({
      label: "Negada",
      tone: "destructive",
    });
    expect(getNotificationPermissionMeta("default")).toEqual({
      label: "Não solicitada",
      tone: "neutral",
    });
    expect(getNotificationPermissionMeta("unsupported")).toEqual({
      label: "Indisponível",
      tone: "neutral",
    });
  });
});

describe("shouldResetPushSubscription", () => {
  it("repõe a inscrição quando a permissão deixa de estar concedida", () => {
    expect(shouldResetPushSubscription("denied")).toBe(true);
    expect(shouldResetPushSubscription("default")).toBe(true);
    expect(shouldResetPushSubscription("unsupported")).toBe(true);
  });

  it("mantém a inscrição quando a permissão está concedida", () => {
    expect(shouldResetPushSubscription("granted")).toBe(false);
  });
});

describe("shouldHideReminderBanner", () => {
  it("esconde o lembrete quando a permissão está concedida e há inscrição", () => {
    expect(shouldHideReminderBanner("granted", true)).toBe(true);
  });

  it("mostra o lembrete quando não há permissão ou inscrição", () => {
    expect(shouldHideReminderBanner("granted", false)).toBe(false);
    expect(shouldHideReminderBanner("default", true)).toBe(false);
    expect(shouldHideReminderBanner("denied", true)).toBe(false);
    expect(shouldHideReminderBanner("unsupported", false)).toBe(false);
  });
});

describe("getReminderBannerCopy", () => {
  it("pede para instalar o app no telemóvel", () => {
    expect(getReminderBannerCopy("ios")).toEqual({
      ariaLabel: "Lembretes no telemóvel",
      title: "Lembretes no telemóvel",
      description: "Instale o app e ative avisos 24h antes da escala.",
    });
    expect(getReminderBannerCopy("android")).toEqual(
      getReminderBannerCopy("ios"),
    );
  });

  it("pede para ativar notificações no navegador do computador", () => {
    expect(getReminderBannerCopy("desktop")).toEqual({
      ariaLabel: "Ativar notificações no computador",
      title: "Ativar notificações no computador",
      description: "Receba avisos 24h antes da escala direto neste navegador.",
    });
  });
});
