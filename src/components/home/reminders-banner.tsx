"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import {
  getReminderBannerCopy,
  shouldHideReminderBanner,
} from "@/lib/notifications/permission";
import {
  detectInstallContext,
  readInstallProbe,
  type InstallPlatform,
} from "@/lib/pwa/install-tutorial";

let cachedPlatform: InstallPlatform | undefined;

function subscribePlatform(): () => void {
  return () => undefined;
}

function getPlatformSnapshot(): InstallPlatform {
  if (cachedPlatform === undefined) {
    const probe = readInstallProbe();
    cachedPlatform = probe ? detectInstallContext(probe).platform : "desktop";
  }
  return cachedPlatform;
}

function getServerPlatformSnapshot(): InstallPlatform {
  return "desktop";
}

export function RemindersBanner() {
  const [hidden, setHidden] = useState(true);
  const platform = useSyncExternalStore(
    subscribePlatform,
    getPlatformSnapshot,
    getServerPlatformSnapshot,
  );
  const copy = getReminderBannerCopy(platform);

  useEffect(() => {
    let active = true;

    async function check() {
      const supportsPush =
        typeof Notification !== "undefined" &&
        "serviceWorker" in navigator &&
        "PushManager" in window;
      if (!supportsPush) {
        if (active) setHidden(false);
        return;
      }

      let hasSubscription = false;
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        hasSubscription = Boolean(subscription);
      } catch {
        hasSubscription = false;
      }

      if (!active) return;
      setHidden(
        shouldHideReminderBanner(Notification.permission, hasSubscription),
      );
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") void check();
    }

    void check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  if (hidden) return null;

  return (
    <section
      aria-label={copy.ariaLabel}
      className="flex items-center justify-between gap-4 rounded-xl border border-primary/15 bg-accent/70 p-4"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-primary">
          <Bell className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">{copy.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {copy.description}
          </p>
        </div>
      </div>
      <Link
        href="/notificacoes"
        prefetch
        className="btn btn-secondary btn-sm shrink-0"
      >
        Ativar
      </Link>
    </section>
  );
}
