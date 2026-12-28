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
  "Registe uma nova música no Repertório Oficial ou nas Músicas Externas.",
);

type NewSongSearchParams = {
  title?: string;
  artist?: string;
  link?: string;
  from?: string;
};

function cleanParam(value: string | undefined, maxLength: number) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

async function NewSongContent({
  searchParams,
}: {
  searchParams: Promise<NewSongSearchParams>;
}) {
  const params = await searchParams;
  return (
    <NewSongView
      fromSuggestion={params.from === "sugestao"}
      prefill={{
        title: cleanParam(params.title, 160),
        mainArtist: cleanParam(params.artist, 160),
        link: cleanParam(params.link, 2048),
      }}
    />
  );
}

async function NewSongView({
  fromSuggestion,
  prefill,
}: {
  fromSuggestion: boolean;
  prefill: {
    title?: string;
    mainArtist?: string;
    link?: string;
  };
}) {
  "use cache: private";
  cacheLife("minutes");

  await requireModule("repertoire");
  await requireLeader();

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/repertorio", label: "Repertório" }}
        title={fromSuggestion ? "Adicionar sugestão" : "Nova música"}
        description={
          fromSuggestion
            ? "Confirme os dados da sugestão, complete os links de mídia e guarde no repertório."
            : "Registe a música e a primeira versão com link."
        }
      />
      <div className="surface p-5 sm:p-6">
        <SongCreateForm prefill={prefill} />
      </div>
    </div>
  );
}

export const instant = false;

export default function NewSongPage({
  searchParams,
}: {
  searchParams: Promise<NewSongSearchParams>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<SongFormPageSkeleton />}>
        <NewSongContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
