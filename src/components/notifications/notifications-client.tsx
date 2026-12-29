"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  RotateCcw,
  Smartphone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { InstallStepsGuide } from "@/components/pwa/install-steps-guide";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import {
  clearAllNotificationsAction,
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markAllNotificationsUnreadAction,
  markNotificationReadAction,
  markNotificationUnreadAction,
  removePushSubscriptionAction,
  removePushSubscriptionByEndpointAction,
  savePushSubscriptionAction,
} from "@/app/notificacoes/actions";
import type { NotificationInboxItem } from "@/lib/notifications/queries";
import {
  getNotificationPermissionMeta,
  shouldResetPushSubscription,
} from "@/lib/notifications/permission";
import {
  getInstallTourSteps,
  type InstallBrowser,
  type InstallContext,
} from "@/lib/pwa/install-tutorial";

type Platform = "ios" | "android" | "desktop";

type DetectedDevice = {
  platform: Platform;
  platformLabel: string;
  browser: string;
  standalone: boolean;
  supportsPush: boolean;
  permission: NotificationPermission | "unsupported";
  iosPushSupported: boolean;
};

type SubscriptionItem = {
  id: string;
  deviceLabel: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string | null;
};

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

function detectDevice(): DetectedDevice {
  const ua = navigator.userAgent;
  const uaData = (
    navigator as Navigator & { userAgentData?: { platform?: string } }
  ).userAgentData;
  const platformHint = (
    uaData?.platform ||
    navigator.platform ||
    ""
  ).toLowerCase();
  const isIPadDesktopMode =
    (platformHint === "macos" || platformHint === "macintel") &&
    navigator.maxTouchPoints > 1;
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || isIPadDesktopMode;
  const isAndroid = /Android/i.test(ua) || platformHint === "android";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const supportsPush =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  const browser = /SamsungBrowser/i.test(ua)
    ? "Samsung Internet"
    : /CriOS|Chrome/i.test(ua)
      ? "Chrome"
      : /Safari/i.test(ua)
        ? "Safari"
        : "Navegador";
  const iosVersionMatch = ua.match(/OS (\d+)[._](\d+)/);
  const iosVersionOk = iosVersionMatch
    ? Number(iosVersionMatch[1]) > 16 ||
      (Number(iosVersionMatch[1]) === 16 && Number(iosVersionMatch[2]) >= 4)
    : true;
  const platform: Platform = isIOS ? "ios" : isAndroid ? "android" : "desktop";
  return {
    platform,
    platformLabel:
      platform === "ios"
        ? "iPhone/iPad"
        : platform === "android"
          ? "Android"
          : "Computador",
    browser,
    standalone,
    supportsPush,
    permission: supportsPush ? Notification.permission : "unsupported",
    iosPushSupported: platform !== "ios" || iosVersionOk,
  };
}

function getInstallContext(device: DetectedDevice): InstallContext {
  let browser: InstallBrowser = "other";
  if (device.platform === "ios") {
    browser = device.browser === "Safari" ? "safari" : "other";
  } else if (device.platform === "android") {
    browser = device.browser === "Chrome" ? "chrome" : "other";
  }
  return {
    platform: device.platform,
    browser,
    standalone: device.standalone,
  };
}

let cachedDevice: DetectedDevice | null | undefined;

function subscribeDevice(): () => void {
  return () => undefined;
}

function getDeviceSnapshot(): DetectedDevice | null {
  if (typeof window === "undefined") return null;
  if (cachedDevice === undefined) cachedDevice = detectDevice();
  return cachedDevice;
}

function getServerDeviceSnapshot(): DetectedDevice | null {
  return null;
}

export function NotificationsClient({
  initialSubscriptions,
  initialNotifications,
}: {
  initialSubscriptions: SubscriptionItem[];
  initialNotifications: NotificationInboxItem[];
}) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingAllUnread, setMarkingAllUnread] = useState(false);
  const [pendingNotificationId, setPendingNotificationId] = useState<
    string | null
  >(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const device = useSyncExternalStore(
    subscribeDevice,
    getDeviceSnapshot,
    getServerDeviceSnapshot,
  );
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  const [permissionOverride, setPermissionOverride] =
    useState<NotificationPermission | null>(null);
  const [busy, setBusy] = useState(false);
  const cleanupInFlight = useRef(false);

  const resetStaleSubscription = useCallback(async () => {
    if (cleanupInFlight.current) return;
    cleanupInFlight.current = true;
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) {
        setCurrentEndpoint(null);
        return;
      }
      await removePushSubscriptionByEndpointAction(subscription.endpoint).catch(
        () => undefined,
      );
      await subscription.unsubscribe();
      setCurrentEndpoint(null);
      toast.info(
        "Notificações desativadas porque a permissão foi revogada no dispositivo.",
      );
      router.refresh();
    } catch {
      toast.error("Não foi possível limpar a inscrição deste dispositivo.");
    } finally {
      cleanupInFlight.current = false;
    }
  }, [router]);

  useEffect(() => {
    if (!device?.supportsPush || typeof Notification === "undefined") return;
    let active = true;
    let status: PermissionStatus | null = null;
    function syncPermission() {
      if (!active) return;
      const permission = Notification.permission;
      setPermissionOverride(permission);
      if (shouldResetPushSubscription(permission)) {
        void resetStaleSubscription();
      }
    }
    syncPermission();
    if (typeof navigator.permissions?.query === "function") {
      navigator.permissions
        .query({ name: "notifications" as PermissionName })
        .then((result) => {
          if (!active) return;
          status = result;
          status.addEventListener("change", syncPermission);
          syncPermission();
        })
        .catch(() => undefined);
    }
    window.addEventListener("focus", syncPermission);
    document.addEventListener("visibilitychange", syncPermission);
    return () => {
      active = false;
      status?.removeEventListener("change", syncPermission);
      window.removeEventListener("focus", syncPermission);
      document.removeEventListener("visibilitychange", syncPermission);
    };
  }, [device?.supportsPush, resetStaleSubscription]);

  useEffect(() => {
    if (!getDeviceSnapshot()?.supportsPush) return;
    let active = true;
    navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.pushManager.getSubscription())
      .then((subscription) => {
        if (!active) return;
        setCurrentEndpoint(subscription?.endpoint ?? null);
        if (
          subscription &&
          typeof Notification !== "undefined" &&
          shouldResetPushSubscription(Notification.permission)
        ) {
          void resetStaleSubscription();
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [resetStaleSubscription]);

  const steps = useMemo(
    () =>
      device && !device.standalone
        ? getInstallTourSteps(getInstallContext(device))
        : [],
    [device],
  );

  const isIOS = device?.platform === "ios";
  const activationAllowed =
    Boolean(device?.supportsPush) &&
    (!isIOS || Boolean(device?.standalone && device?.iosPushSupported));

  async function handleActivate() {
    if (!device) return;
    setBusy(true);
    try {
      if (!activationAllowed) {
        throw new Error(
          "Neste dispositivo, instale a aplicação e abra pelo ícone antes de ativar.",
        );
      }
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        throw new Error("Chave pública VAPID não configurada.");
      }
      let nextPermission = Notification.permission;
      if (nextPermission === "default") {
        nextPermission = await Notification.requestPermission();
      }
      setPermissionOverride(nextPermission);
      if (nextPermission !== "granted") {
        throw new Error(
          "Permissão de notificações não concedida. Verifique as definições do navegador.",
        );
      }
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            publicKey,
          ) as BufferSource,
        });
      }
      const json = subscription.toJSON();
      const p256dh = json.keys?.p256dh;
      const auth = json.keys?.auth;
      if (!p256dh || !auth) {
        throw new Error("Não foi possível obter as chaves da inscrição.");
      }
      const result = await savePushSubscriptionAction({
        endpoint: subscription.endpoint,
        keys: { p256dh, auth },
        deviceLabel: `${device.platformLabel} (${device.browser})`,
      });
      if (result?.error) throw new Error(result.error);
      setCurrentEndpoint(subscription.endpoint);
      toast.success("Notificações ativadas neste dispositivo.");
      router.refresh();
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Não foi possível ativar as notificações.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDeactivateCurrent() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await removePushSubscriptionByEndpointAction(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setCurrentEndpoint(null);
      toast.success("Notificações desativadas neste dispositivo.");
      router.refresh();
    } catch {
      toast.error("Não foi possível desativar as notificações.");
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkRead(id: string) {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id && !item.readAt
          ? { ...item, readAt: new Date().toISOString() }
          : item,
      ),
    );
    await markNotificationReadAction(id);
    router.refresh();
  }

  async function handleToggleRead(item: NotificationInboxItem) {
    if (pendingNotificationId) return;
    setPendingNotificationId(item.id);
    try {
      const nextRead = !item.readAt;
      const result = nextRead
        ? await markNotificationReadAction(item.id)
        : await markNotificationUnreadAction(item.id);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      const readAt = nextRead ? new Date().toISOString() : null;
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === item.id
            ? { ...notification, readAt }
            : notification,
        ),
      );
      router.refresh();
    } catch {
      toast.error("Não foi possível atualizar a notificação.");
    } finally {
      setPendingNotificationId(null);
    }
  }

  async function handleDeleteNotification(id: string) {
    if (pendingNotificationId) return;
    setPendingNotificationId(id);
    try {
      const result = await deleteNotificationAction(id);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      setNotifications((current) =>
        current.filter((notification) => notification.id !== id),
      );
      toast.success("Notificação apagada.");
      router.refresh();
    } catch {
      toast.error("Não foi possível apagar a notificação.");
    } finally {
      setPendingNotificationId(null);
    }
  }

  async function handleClearAllNotifications() {
    if (clearingAll) return;
    setClearingAll(true);
    try {
      const result = await clearAllNotificationsAction();
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      setNotifications([]);
      setClearDialogOpen(false);
      toast.success("Notificações limpas.");
      router.refresh();
    } catch {
      toast.error("Não foi possível limpar as notificações.");
    } finally {
      setClearingAll(false);
    }
  }

  async function handleMarkAllRead() {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      const result = await markAllNotificationsReadAction();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      const readAt = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) => (item.readAt ? item : { ...item, readAt })),
      );
      router.refresh();
    } catch {
      toast.error("Não foi possível marcar as notificações como lidas.");
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleMarkAllUnread() {
    if (markingAllUnread) return;
    setMarkingAllUnread(true);
    try {
      const result = await markAllNotificationsUnreadAction();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setNotifications((current) =>
        current.map((item) => (item.readAt ? { ...item, readAt: null } : item)),
      );
      router.refresh();
    } catch {
      toast.error("Não foi possível marcar as notificações como não lidas.");
    } finally {
      setMarkingAllUnread(false);
    }
  }

  async function handleRemoveSubscription(id: string) {
    setBusy(true);
    try {
      const result = await removePushSubscriptionAction(id);
      if (result?.error) throw new Error(result.error);
      toast.success("Dispositivo removido.");
      router.refresh();
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Não foi possível remover.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!device) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="A detetar dispositivo"
        className="space-y-6"
      >
        <div className="space-y-2 border-b border-border pb-5">
          <div
            aria-hidden="true"
            className="skeleton-shimmer h-7 w-72 max-w-full rounded-md"
          />
          <div
            aria-hidden="true"
            className="skeleton-shimmer h-4 w-56 max-w-full rounded-md"
          />
        </div>
        <div
          aria-hidden="true"
          className="skeleton-shimmer h-28 w-full rounded-2xl"
        />
        <div
          aria-hidden="true"
          className="skeleton-shimmer h-44 w-full rounded-2xl"
        />
        <div
          aria-hidden="true"
          className="skeleton-shimmer h-28 w-full rounded-2xl"
        />
      </div>
    );
  }

  const deviceBlocked =
    (isIOS && !device.iosPushSupported) || (isIOS && !device.standalone);
  const permission = permissionOverride ?? device.permission;
  const permissionMeta = getNotificationPermissionMeta(permission);
  const permissionTone =
    permissionMeta.tone === "success"
      ? "text-success"
      : permissionMeta.tone === "destructive"
        ? "text-destructive"
        : "text-foreground";

  const unreadCount = notifications.filter((item) => !item.readAt).length;
  const readCount = notifications.length - unreadCount;
  const installedAndConfigured =
    device.standalone && permission === "granted" && Boolean(currentEndpoint);
  const installSection = (
    <section className="surface overflow-hidden">
      <button
        type="button"
        onClick={() => setInstallOpen((current) => !current)}
        aria-expanded={installOpen}
        aria-controls="install-guide-content"
        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Smartphone
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="min-w-0">
            {device.standalone
              ? "Aplicação instalada"
              : "Instalar app no telemóvel"}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            installOpen && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
      {installOpen ? (
        <div
          id="install-guide-content"
          className="space-y-4 border-t border-border p-4 sm:p-5"
        >
          {steps.length > 0 ? (
            <InstallStepsGuide steps={steps} />
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {device.standalone
                ? "O Cântico já está instalado neste dispositivo. Ative as notificações abaixo para receber os lembretes das escalas."
                : "Para receber lembretes no telemóvel, instale o app: abra o Cântico no Safari (iPhone) ou no Chrome (Android) e adicione-o à ecrã inicial. No computador, o app funciona direto no navegador."}
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
  const notificationCenter = (
    <section
      aria-label="Central de notificações"
      className="surface overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
            aria-hidden="true"
          >
            <Bell className="size-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="section-title">Central de notificações</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {unreadCount > 0
                ? `${unreadCount} ${unreadCount === 1 ? "notificação por ler" : "notificações por ler"}.`
                : "Estás em dia com as notificações."}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={markingAll}
              className="btn btn-secondary btn-sm"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              {markingAll ? "A marcar..." : "Marcar todas como lidas"}
            </button>
          ) : null}
          {readCount > 0 ? (
            <button
              type="button"
              onClick={() => void handleMarkAllUnread()}
              disabled={markingAllUnread}
              className="btn btn-secondary btn-sm"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              {markingAllUnread
                ? "A desmarcar..."
                : "Marcar todas como não lidas"}
            </button>
          ) : null}
          {notifications.length > 0 ? (
            <button
              type="button"
              onClick={() => setClearDialogOpen(true)}
              disabled={clearingAll}
              className="btn btn-danger btn-sm"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Limpar tudo
            </button>
          ) : null}
        </div>
      </div>
      {notifications.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground sm:px-6">
          Sem notificações por agora.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {notifications.map((item) => {
            const unread = !item.readAt;
            const pending = pendingNotificationId === item.id;
            return (
              <li
                key={item.id}
                className={cn("py-3.5", unread && "bg-accent/30")}
              >
                <Link
                  href={item.href}
                  prefetch
                  onClick={() => {
                    if (unread) void handleMarkRead(item.id);
                  }}
                  className="flex min-h-10 min-w-0 items-start gap-3 px-5 py-1 transition-colors hover:bg-secondary/40 sm:px-6"
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      unread ? "bg-primary" : "bg-border",
                    )}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <span
                        className={cn(
                          "text-sm",
                          unread
                            ? "font-semibold text-foreground"
                            : "font-medium text-muted-foreground",
                        )}
                      >
                        {item.title}
                      </span>
                      <time className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                        {new Date(item.createdAt).toLocaleString("pt-PT", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                      {item.body}
                    </span>
                  </span>
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-2 px-5 pl-10 sm:px-6 sm:pl-11">
                  <button
                    type="button"
                    onClick={() => void handleToggleRead(item)}
                    disabled={pending}
                    className="btn btn-secondary btn-sm"
                  >
                    {unread ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                    )}
                    {unread ? "Marcar como lida" : "Desmarcar como não lida"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteNotification(item.id)}
                    disabled={pending}
                    className="btn btn-danger btn-sm"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Apagar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      <ConfirmDialog
        open={clearDialogOpen}
        onOpenChange={setClearDialogOpen}
        title="Limpar todas as notificações?"
        description="Remove da central todas as notificações recebidas. As escalas, eventos e repertório não são alterados."
        confirmLabel="Limpar tudo"
        pendingLabel="A limpar..."
        cancelLabel="Cancelar"
        onConfirm={() => void handleClearAllNotifications()}
        pending={clearingAll}
      />
      <PageHeader
        title="Notificações"
        description={`${device.platformLabel} · ${device.browser} · ${
          device.standalone ? "App instalada" : "No navegador"
        }`}
      />

      {installedAndConfigured ? (
        notificationCenter
      ) : (
        <div className="space-y-4">
          {installSection}
          {notificationCenter}
        </div>
      )}

      <section
        aria-label="Estado do dispositivo"
        className="surface grid gap-3 p-4 sm:grid-cols-2 sm:p-5"
      >
        <div className="rounded-xl bg-secondary/60 px-4 py-3">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Notificações push
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm font-medium">
            <span
              className={
                device.supportsPush
                  ? "size-2 rounded-full bg-success"
                  : "size-2 rounded-full bg-muted-foreground"
              }
              aria-hidden="true"
            />
            {device.supportsPush ? "Suportadas" : "Não suportadas"}
          </p>
        </div>
        <div className="rounded-xl bg-secondary/60 px-4 py-3">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Permissão
          </p>
          <p
            className={`mt-1 flex items-center gap-2 text-sm font-medium ${permissionTone}`}
          >
            <span
              className={
                permissionMeta.tone === "success"
                  ? "size-2 rounded-full bg-success"
                  : permissionMeta.tone === "destructive"
                    ? "size-2 rounded-full bg-destructive"
                    : "size-2 rounded-full bg-muted-foreground"
              }
              aria-hidden="true"
            />
            {permissionMeta.label}
          </p>
        </div>
        {isIOS && !device.iosPushSupported ? (
          <p
            role="alert"
            className="rounded-xl bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive sm:col-span-2"
          >
            O Web Push em iPhone requer iOS/iPadOS 16.4 ou posterior. Pode
            consultar as suas escalas diretamente na aplicação.
          </p>
        ) : null}
      </section>

      <section
        aria-label="Ativar notificações"
        className="surface space-y-3 p-5 sm:p-6"
      >
        <h2 className="section-title">Notificações neste dispositivo</h2>
        {deviceBlocked ? (
          <p className="rounded-xl bg-secondary/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {isIOS && !device.iosPushSupported
              ? "Este dispositivo não suporta notificações push nesta versão de iOS ou iPadOS. Pode consultar as escalas na mesma."
              : "No iPhone, adicione a aplicação ao ecrã inicial e abra-a pelo ícone para ativar notificações."}
          </p>
        ) : null}
        {permission === "denied" ? (
          <p className="rounded-xl bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive">
            As notificações estão bloqueadas. Autorize-as nas definições do
            navegador e tente novamente.
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => void handleActivate()}
            disabled={busy || !activationAllowed}
            className="btn btn-primary"
          >
            <Bell className="size-4" aria-hidden="true" />
            {currentEndpoint
              ? "Atualizar inscrição deste dispositivo"
              : "Ativar notificações neste dispositivo"}
          </button>
          {currentEndpoint ? (
            <button
              type="button"
              onClick={() => void handleDeactivateCurrent()}
              disabled={busy}
              className="btn btn-secondary btn-sm"
            >
              Desativar neste dispositivo
            </button>
          ) : null}
        </div>
      </section>

      <section
        aria-label="Dispositivos inscritos"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">Dispositivos inscritos</h2>
          <span className="chip font-mono tabular-nums">
            {initialSubscriptions.length}
          </span>
        </div>
        {initialSubscriptions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-5 text-center text-sm text-muted-foreground">
            Quando ativar notificações, os dispositivos inscritos aparecem aqui.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {initialSubscriptions.map((subscription) => (
              <div
                key={subscription.id}
                className="flex min-h-14 items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"
                    aria-hidden="true"
                  >
                    <Smartphone className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {subscription.deviceLabel ?? "Dispositivo"}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                      Desde{" "}
                      {new Date(subscription.createdAt).toLocaleDateString(
                        "pt-BR",
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveSubscription(subscription.id)}
                  disabled={busy}
                  aria-label={`Remover inscrição de ${subscription.deviceLabel ?? "dispositivo"}`}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
