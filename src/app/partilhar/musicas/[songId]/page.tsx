import { Suspense } from "react";
import type { Metadata } from "next";
import { ExternalLink, Layers, Music2 } from "lucide-react";
import { MediaPreviewButton } from "@/components/repertoire/media-preview-button";
import { parseMediaUrl } from "@/lib/repertoire/media";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PublicPageSkeleton } from "@/components/ui/skeletons";
import { PublicShell } from "@/components/sharing/public-shell";
import { formatBpm } from "@/lib/repertoire/policy";
import { getPublicSongById } from "@/lib/sharing/queries";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ songId: string }>;
}): Promise<Metadata> {
  const { songId } = await params;
  const song = await getPublicSongById(songId);
  if (!song) {
    return buildPageMetadata(
      "Música",
      "Consulte a música, versões disponíveis e link para a cifra.",
    );
  }

  const bank =
    song.bank === "official" ? "Repertório Oficial" : "Músicas Externas";
  const key = song.originalKey ? ` · Tom original ${song.originalKey}` : "";
  const bpm = formatBpm(song.bpm);
  return buildPageMetadata(
    song.title,
    `${song.mainArtist} · ${bank}${key}${bpm ? ` · ${bpm}` : ""}. Versões disponíveis e link para a cifra.`,
    {
      brandName: song.organizationName,
      brandLogoUrl:
        song.organizationLogoLargeUrl ?? song.organizationLogoSmallUrl,
      faviconUrl: song.organizationFaviconUrl,
    },
  );
}

async function PublicSongContent({
  params,
}: {
  params: Promise<{ songId: string }>;
}) {
  const { songId } = await params;
  const song = await getPublicSongById(songId);

  if (!song) {
    return (
      <PublicShell>
        <EmptyState
          icon={Music2}
          titleAs="h1"
          title="Música não encontrada"
          description="Esta página pública não está disponível."
        />
      </PublicShell>
    );
  }

  return (
    <PublicShell
      brandName={song.organizationName}
      brandLogoSmallUrl={song.organizationLogoSmallUrl}
      brandLogoLargeUrl={song.organizationLogoLargeUrl}
      brandLogoSmallInvertTheme={song.organizationLogoSmallInvertTheme}
      brandLogoLargeInvertTheme={song.organizationLogoLargeInvertTheme}
      brandHideName={song.organizationHideBrandName}
    >
      <div className="space-y-8">
        <PageHeader
          badge={
            <span className="chip bg-accent text-accent-foreground">
              {song.bank === "official"
                ? "Repertório Oficial"
                : "Músicas Externas"}
            </span>
          }
          title={song.title}
          meta={
            <p className="text-sm text-muted-foreground">
              {song.mainArtist}
              {song.originalKey ? ` · Tom original ${song.originalKey}` : ""}
              {song.bpm ? ` · ${song.bpm} BPM` : ""}
            </p>
          }
          actions={
            song.chordsUrl ? (
              <a
                href={song.chordsUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm"
              >
                Cifra{song.chordsVerified ? " · verificada" : ""}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            ) : undefined
          }
        />

        <section aria-label="Versões" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="section-title flex items-center gap-2">
              <Layers className="size-4 text-primary" aria-hidden="true" />
              Versões
            </h2>
            <span className="chip font-mono tabular-nums">
              {song.versions.length}
            </span>
          </div>
          {song.versions.length === 0 ? (
            <div className="surface px-4 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                Sem versões registadas.
              </p>
            </div>
          ) : (
            <div className="surface divide-y divide-border px-4 sm:px-5">
              {song.versions.map((version, index) => (
                <div key={version.id} className="space-y-1 py-3.5">
                  <div className="flex min-h-10 items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {version.label ?? (index === 0 ? "Original" : "Versão")}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {version.performer ?? song.mainArtist}
                        {version.originalKey
                          ? ` · Tom original ${version.originalKey}`
                          : ""}
                        {version.bpm ? ` · ${version.bpm} BPM` : ""}
                        {version.musicalKey
                          ? ` · Tom ${version.musicalKey}`
                          : ""}
                      </p>
                      {version.chordsUrl ? (
                        <a
                          href={version.chordsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Cifra{version.chordsVerified ? " · verificada" : ""}
                        </a>
                      ) : null}
                    </div>
                    {parseMediaUrl(version.url) ? null : (
                      <a
                        href={version.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm shrink-0"
                      >
                        Ouvir
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {parseMediaUrl(version.url) ? (
                    <MediaPreviewButton
                      url={version.url}
                      title={`${song.title} · ${version.label ?? "Original"}`}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PublicShell>
  );
}

export default function PublicSongPage({
  params,
}: {
  params: Promise<{ songId: string }>;
}) {
  return (
    <Suspense fallback={<PublicPageSkeleton />}>
      <PublicSongContent params={params} />
    </Suspense>
  );
}
