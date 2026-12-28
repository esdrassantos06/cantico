"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw, TriangleAlert } from "lucide-react";
import { StatusScreen } from "@/components/system/status-screen";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      mark={
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <TriangleAlert className="size-5" aria-hidden="true" />
        </span>
      }
      title="Não foi possível carregar esta página"
      description="Algo correu mal ao carregar o conteúdo. Tenta novamente; se o problema continuar, atualiza a página ou volta mais tarde."
      reference={error.digest}
      actions={
        <>
          <button type="button" onClick={reset} className="btn btn-primary">
            <RotateCw className="size-4" aria-hidden="true" />
            Tentar novamente
          </button>
          <Link href="/" prefetch className="btn btn-outline">
            Ir para o início
          </Link>
        </>
      }
    />
  );
}
