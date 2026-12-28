import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { ClearOfflineDataButton } from "@/components/offline/clear-offline-data-button";
import { StatusCode, StatusScreen } from "@/components/system/status-screen";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Sem ligação",
  "Não foi possível contactar o servidor do Cântico.",
);

export default function OfflinePage() {
  return (
    <StatusScreen
      mark={<StatusCode>Offline</StatusCode>}
      title="Sem ligação à internet"
      description="Não foi possível contactar o servidor. Verifique a ligação e tente novamente. Os últimos dados sincronizados podem continuar disponíveis nas páginas de leitura."
      actions={
        <>
          <Link href="/" className="btn btn-primary">
            <WifiOff className="size-4" aria-hidden="true" />
            Tentar novamente
          </Link>
          <Link href="/offline/eventos" className="btn btn-outline">
            Eventos offline
          </Link>
          <Link href="/offline/repertorio" className="btn btn-outline">
            Repertório offline
          </Link>
          <ClearOfflineDataButton />
        </>
      }
    />
  );
}
