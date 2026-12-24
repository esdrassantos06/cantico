import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { PlaylistImportClient } from "@/components/repertoire/playlist-import-client";
import { PageHeader } from "@/components/ui/page-header";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Importar músicas" };

async function ImportContent() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/repertorio", label: "Repertório" }}
        title="Importar músicas em lote"
        description="Analise uma playlist do YouTube/Spotify ou cole uma lista, verifique os dados e confirme a importação."
      />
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
