import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { AppShell } from "@/components/layout/app-shell";
import { SongCreateForm } from "@/components/repertoire/song-create-form";
import { PageHeader } from "@/components/ui/page-header";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader, requireModule } from "@/lib/auth/session";

export const metadata: Metadata = buildPageMetadata(
  "Nova música",
  "Cadastre uma nova música no Repertório Oficial ou nas Músicas Externas.",
);

async function NewSongContent() {
  "use cache: private";
  cacheLife("minutes");

  await requireModule("repertoire");
  await requireLeader();

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/repertorio", label: "Repertório" }}
        title="Nova música"
        description="Cadastre a música e a primeira versão com link."
      />
      <div className="surface p-5 sm:p-6">
        <SongCreateForm />
      </div>
    </div>
  );
}

export const instant = false;

export default function NewSongPage() {
  return (
    <AppShell>
      <Suspense fallback={<SongFormPageSkeleton />}>
        <NewSongContent />
      </Suspense>
    </AppShell>
  );
}
