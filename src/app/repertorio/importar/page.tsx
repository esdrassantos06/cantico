import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { AppShell } from "@/components/layout/app-shell";
import { PlaylistImportClient } from "@/components/repertoire/playlist-import-client";
import { PageHeader } from "@/components/ui/page-header";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader, requireModule } from "@/lib/auth/session";

export const metadata: Metadata = buildPageMetadata(
  "Importar músicas",
  "Importe músicas únicas ou playlists do YouTube, Spotify ou lista manual.",
);

async function ImportContent() {
  "use cache: private";
  cacheLife("minutes");

  await requireModule("repertoire");
  await requireLeader();
  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/repertorio", label: "Repertório" }}
        title="Importar músicas"
        description="Analise uma música ou playlist do YouTube/Spotify, ou cole uma lista, verifique os dados e confirme a importação."
      />
      <PlaylistImportClient />
    </div>
  );
}

export const instant = false;

export default function ImportSongsPage() {
  return (
    <AppShell>
      <Suspense fallback={<SongFormPageSkeleton />}>
        <ImportContent />
      </Suspense>
    </AppShell>
  );
}
