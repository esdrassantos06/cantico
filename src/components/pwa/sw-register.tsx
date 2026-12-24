"use client";

import { useEffect } from "react";

export function SwRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // O registo é falível em ambientes sem HTTPS/localhost; a página de notificações mostra o estado.
    });
  }, []);

  return null;
}
