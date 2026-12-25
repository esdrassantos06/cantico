export type NotificationPermissionState =
  | NotificationPermission
  | "unsupported";

export type NotificationPermissionMeta = {
  label: string;
  tone: "success" | "destructive" | "neutral";
};

export function getNotificationPermissionMeta(
  permission: NotificationPermissionState,
): NotificationPermissionMeta {
  if (permission === "granted") {
    return { label: "Autorizada", tone: "success" };
  }
  if (permission === "denied") {
    return { label: "Negada", tone: "destructive" };
  }
  if (permission === "default") {
    return { label: "Não solicitada", tone: "neutral" };
  }
  return { label: "Indisponível", tone: "neutral" };
}

export function shouldResetPushSubscription(
  permission: NotificationPermissionState,
): boolean {
  return permission !== "granted";
}

export function shouldHideReminderBanner(
  permission: NotificationPermissionState,
  hasSubscription: boolean,
): boolean {
  return permission === "granted" && hasSubscription;
}
