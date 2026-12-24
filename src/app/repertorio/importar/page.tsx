import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { PlaylistImportClient } from "@/components/repertoire/playlist-import-client";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Importar músicas" };

async function ImportContent() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-border space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Importar músicas em lote
        </h1>
        <p className="text-sm text-muted-foreground">
          Analise uma playlist do YouTube/Spotify ou cole uma lista, verifique
          os dados e confirme a importação.
        </p>
      </div>
      <PlaylistImportClient />
    </div>
  );
}

export default function ImportSongsPage() {
  return (
    <AppShell>
      <Suspense fallback={<SongFormPageSkeleton />}>
        <ImportContent />
      </Suspense>
    </AppShell>
  );
}
