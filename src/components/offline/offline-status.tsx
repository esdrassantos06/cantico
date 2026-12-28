"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export function OfflineStatus() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    function update() {
      setOffline(!navigator.onLine);
    }
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!offline) return;
    function blockSubmit(event: Event) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    document.addEventListener("submit", blockSubmit, true);
    return () => document.removeEventListener("submit", blockSubmit, true);
  }, [offline]);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-foreground sm:px-6"
    >
      <p className="flex items-center gap-2">
        <WifiOff className="size-4 shrink-0 text-warning" aria-hidden="true" />
        Sem ligação: está em modo de leitura. Formulários e ações estão
        indisponíveis.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/offline/eventos"
          className="font-medium underline underline-offset-4"
        >
          Eventos offline
        </Link>
        <Link
          href="/offline/repertorio"
          className="font-medium underline underline-offset-4"
        >
          Repertório offline
        </Link>
      </div>
    </div>
  );
}
