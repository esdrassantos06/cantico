import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { PlaylistImportClient } from "@/components/repertoire/playlist-import-client";
import { PageHeader } from "@/components/ui/page-header";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader, requireModule } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Importar músicas",
    "Importe músicas únicas ou playlists do YouTube, Spotify ou lista manual.",
  );
}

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
        description="Importe uma música ou playlist do YouTube/Spotify, ou cole uma lista, e confirme os dados antes de guardar."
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
