import { describe, expect, it } from "vitest";
import { getNotificationPermissionMeta } from "./permission";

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
