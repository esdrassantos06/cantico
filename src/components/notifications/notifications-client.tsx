"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { Bell, Smartphone, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import {
  removePushSubscriptionAction,
  removePushSubscriptionByEndpointAction,
  savePushSubscriptionAction,
} from "@/app/notificacoes/actions";
import {
  getNotificationPermissionMeta,
  shouldResetPushSubscription,
} from "@/lib/notifications/permission";
import { cn } from "@/lib/utils";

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
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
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
  const platformHint = (uaData?.platform || navigator.platform || "").toLowerCase();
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
  const platform: Platform = isIOS
    ? "ios"
    : isAndroid
      ? "android"
      : "desktop";
  return {
    platform,
    platformLabel:
      platform === "ios" ? "iPhone/iPad" : platform === "android" ? "Android" : "Computador",
    browser,
    standalone,
    supportsPush,
    permission: supportsPush ? Notification.permission : "unsupported",
    iosPushSupported: platform !== "ios" || iosVersionOk,
  };
}

function getTutorialSteps(device: DetectedDevice): string[] {
  if (device.platform === "ios") {
    if (!device.standalone) {
      return [
        "Abrir o endereço da aplicação no Safari. Guardar nos favoritos não ativa Web Push.",
        "Tocar no botão de partilha.",
        "Deslizar as opções até encontrar Adicionar ao ecrã principal.",
        "Selecionar essa opção.",
        "Ativar Abrir como aplicação web, quando a opção aparecer.",
        "Tocar em Adicionar.",
        "Voltar ao ecrã inicial do iPhone e abrir a aplicação pelo novo ícone.",
        "Entrar na conta.",
        "Tocar em Ativar notificações e aceitar a autorização do iOS.",
      ];
    }
    return [
      "A aplicação já está instalada no ecrã inicial.",
      "Tocar em Ativar notificações neste dispositivo.",
      "Aceitar a autorização apresentada pelo iOS.",
    ];
  }
  if (device.platform === "android") {
    if (!device.standalone) {
      return [
        `Abrir o site no ${device.browser}.`,
        "Abrir o menu dos três pontos no canto superior.",
        "Escolher Instalar aplicação ou Adicionar ao ecrã inicial.",
        "Confirmar a instalação.",
        "Abrir a aplicação pelo ícone criado no celular.",
        "Entrar na conta.",
        "Tocar em Ativar notificações e permitir a autorização.",
      ];
    }
    return [
      "A aplicação já está instalada no ecrã inicial.",
      "Tocar em Ativar notificações neste dispositivo.",
      "Permitir notificações quando o Android ou o navegador solicitar.",
    ];
  }
  return [
    "Pode usar a aplicação normalmente no navegador.",
    "Para receber lembretes em qualquer lugar, recomendamos instalar no celular.",
    "Se desejar, ative notificações diretamente neste navegador.",
  ];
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
}: {
  initialSubscriptions: SubscriptionItem[];
}) {
  const router = useRouter();
  const device = useSyncExternalStore(
    subscribeDevice,
    getDeviceSnapshot,
    getServerDeviceSnapshot,
  );
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  const [permissionOverride, setPermissionOverride] = useState<
    NotificationPermission | null
  >(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [tutorialDone, setTutorialDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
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
      setMessage(
        "Notificações desativadas porque a permissão foi revogada no dispositivo.",
      );
      router.refresh();
    } catch {
      setError("Não foi possível limpar a inscrição deste dispositivo.");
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
    () => (device ? getTutorialSteps(device) : []),
    [device],
  );

  const isIOS = device?.platform === "ios";
  const activationAllowed =
    Boolean(device?.supportsPush) &&
    (!isIOS || Boolean(device?.standalone && device?.iosPushSupported));

  async function handleActivate() {
    if (!device) return;
    setError(null);
    setMessage(null);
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
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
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
      setMessage("Notificações ativadas neste dispositivo.");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Não foi possível ativar as notificações.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDeactivateCurrent() {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await removePushSubscriptionByEndpointAction(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setCurrentEndpoint(null);
      setMessage("Notificações desativadas neste dispositivo.");
      router.refresh();
    } catch {
      setError("Não foi possível desativar as notificações.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveSubscription(id: string) {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const result = await removePushSubscriptionAction(id);
      if (result?.error) throw new Error(result.error);
      setMessage("Dispositivo removido.");
      router.refresh();
    } catch (caught) {
      setError(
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
          <div aria-hidden="true" className="skeleton-shimmer h-7 w-72 max-w-full rounded-md" />
          <div aria-hidden="true" className="skeleton-shimmer h-4 w-56 max-w-full rounded-md" />
        </div>
        <div aria-hidden="true" className="skeleton-shimmer h-28 w-full rounded-2xl" />
        <div aria-hidden="true" className="skeleton-shimmer h-44 w-full rounded-2xl" />
        <div aria-hidden="true" className="skeleton-shimmer h-28 w-full rounded-2xl" />
      </div>
    );
  }

  const deviceBlocked =
    (isIOS && !device.iosPushSupported) ||
    (isIOS && !device.standalone);
  const permission = permissionOverride ?? device.permission;
  const permissionMeta = getNotificationPermissionMeta(permission);
  const permissionTone =
    permissionMeta.tone === "success"
      ? "text-success"
      : permissionMeta.tone === "destructive"
        ? "text-destructive"
        : "text-foreground";

  return (
    <div className="stagger-enter space-y-8">
      <PageHeader
        title="Instalar aplicação e ativar notificações"
        description={`${device.platformLabel} · ${device.browser} · ${
          device.standalone ? "App instalada" : "No navegador"
        }`}
      />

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
          <p className={`mt-1 flex items-center gap-2 text-sm font-medium ${permissionTone}`}>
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

      <section aria-label="Tutorial passo a passo" className="surface space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">Instalação e ativação</h2>
          {!tutorialDone && steps.length > 0 ? (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              Passo {stepIndex + 1} de {steps.length}
            </span>
          ) : null}
        </div>
        {tutorialDone ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-primary">
              Instruções concluídas.
            </p>
            <button
              type="button"
              onClick={() => {
                setTutorialDone(false);
                setStepIndex(0);
              }}
              className="btn btn-secondary btn-sm"
            >
              Rever instruções
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {steps.length > 1 ? (
              <div
                className="h-1.5 overflow-hidden rounded-full bg-secondary"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{
                    width: `${((stepIndex + 1) / steps.length) * 100}%`,
                  }}
                />
              </div>
            ) : null}
            <p className="text-sm leading-relaxed text-foreground">
              {steps[stepIndex]}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {steps.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setStepIndex((current) => Math.max(0, current - 1))
                  }
                  disabled={stepIndex === 0}
                  className="btn btn-secondary btn-sm"
                >
                  Anterior
                </button>
              ) : null}
              {stepIndex < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStepIndex((current) => current + 1)}
                  className="btn btn-primary btn-sm"
                >
                  Próximo
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTutorialDone(true)}
                  className="btn btn-primary btn-sm"
                >
                  Concluir
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      <section aria-label="Ativar notificações" className="surface space-y-3 p-5 sm:p-6">
        <h2 className="section-title">Notificações neste dispositivo</h2>
        {deviceBlocked ? (
          <p className="rounded-xl bg-secondary/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {isIOS && !device.iosPushSupported
              ? "Este dispositivo não suporta Web Push nesta versão."
              : "No iPhone, adicione a aplicação ao ecrã inicial e abra-a pelo ícone para ativar notificações."}
          </p>
        ) : null}
        {permission === "denied" ? (
          <p className="rounded-xl bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive">
            As notificações estão bloqueadas nas definições do navegador.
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
        <p
          role={error ? "alert" : "status"}
          className={cn(
            "text-sm",
            error ? "text-destructive" : "text-primary",
          )}
        >
          {error ?? message ?? ""}
        </p>
      </section>

      <section aria-label="Dispositivos inscritos" className="surface space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">Dispositivos inscritos</h2>
          <span className="chip font-mono tabular-nums">
            {initialSubscriptions.length}
          </span>
        </div>
        {initialSubscriptions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-5 text-center text-sm text-muted-foreground">
            Nenhum dispositivo inscrito.
          </p>
        ) : (
          <div className="stagger-enter divide-y divide-border">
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
