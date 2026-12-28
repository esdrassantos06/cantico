"use client";

import { useEffect } from "react";

export function SwRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(
            registrations.map((registration) => registration.unregister()),
          ),
        )
        .catch(() => {
          // Em desenvolvimento a limpeza é best-effort.
        });
      if ("caches" in window) {
        void caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys
                .filter((key) => key.startsWith("cantico-"))
                .map((key) => caches.delete(key)),
            ),
          )
          .catch(() => {
            // Caches indisponíveis não impedem o funcionamento da aplicação.
          });
      }
      return;
    }

    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // O registo é falível em ambientes sem HTTPS/localhost; a página de notificações mostra o estado.
    });
  }, []);

  return null;
}
