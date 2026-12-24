"use client";

import { removePushSubscriptionByEndpointAction } from "@/app/notificacoes/actions";
import { authClient } from "@/lib/auth/client";

export async function signOutWithCleanup(): Promise<void> {
  try {
    if ("serviceWorker" in navigator) {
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
