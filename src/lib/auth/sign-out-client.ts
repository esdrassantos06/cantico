"use client";

import { removePushSubscriptionByEndpointAction } from "@/app/notificacoes/actions";
import { authClient } from "@/lib/auth/client";
import { clearOfflineData } from "@/lib/offline/db";
import { clearLastTab } from "@/lib/navigation/last-tab";
import { clearAllAvatarDrafts } from "@/lib/avatar/draft";
import { clearAvatarMorphOrigin } from "@/lib/avatar/morph";
import { clearAllFirstStepsIgnored } from "@/lib/home/first-steps";

export async function signOutWithCleanup(): Promise<void> {
  try {
    await clearOfflineData();
  } catch {
    // A limpeza dos dados offline é best-effort; o logout não deve falhar.
  }
  try {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription?.endpoint) {
        await removePushSubscriptionByEndpointAction(subscription.endpoint);
      }
    }
  } catch {
    // A limpeza da inscrição push é best-effort; o logout não deve falhar por causa disso.
  }
  await authClient.signOut();
}

export async function signOutAndRedirect(): Promise<void> {
  await signOutWithCleanup();
  clearLastTab();
  clearAllAvatarDrafts();
  clearAvatarMorphOrigin();
  clearAllFirstStepsIgnored();
  window.location.replace("/login");
}
