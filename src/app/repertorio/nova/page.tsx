import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { SongCreateForm } from "@/components/repertoire/song-create-form";
import { PageHeader } from "@/components/ui/page-header";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader, requireModule } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Nova música",
    "Registe uma nova música no Repertório Oficial ou nas Músicas Externas.",
  );
}

type NewSongSearchParams = {
  title?: string;
  artist?: string;
  link?: string;
  from?: string;
  suggestionId?: string;
};

function cleanParam(value: string | undefined, maxLength: number) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

function cleanUuid(value: string | undefined) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    trimmed,
  )
    ? trimmed
    : undefined;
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
      suggestionId={cleanUuid(params.suggestionId)}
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
  suggestionId,
  prefill,
}: {
  fromSuggestion: boolean;
  suggestionId?: string;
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
        <SongCreateForm prefill={prefill} suggestionId={suggestionId} />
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
