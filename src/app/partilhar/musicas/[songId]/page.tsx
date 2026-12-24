import { Suspense } from "react";
import type { Metadata } from "next";
import {ExternalLink} from "lucide-react";
import { PublicPageSkeleton } from "@/components/ui/skeletons";
import { getPublicSongById } from "@/lib/sharing/queries";

export const metadata: Metadata = { title: "Música" };

async function PublicSongContent({
  params,
}: {
  params: Promise<{ songId: string }>;
}) {
  const { songId } = await params;
  const song = await getPublicSongById(songId);

  if (!song) {
    return (
      <main className="min-h-dvh bg-background text-foreground px-5 py-16">
        <div className="mx-auto max-w-2xl space-y-2">
          <p className="text-xs font-medium text-primary">Cântico</p>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            Música não encontrada
          </h1>
          <p className="text-sm text-muted-foreground">
            Esta página pública não está disponível.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-background text-foreground px-5 py-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="pb-4 border-b border-border space-y-2">
          <p className="text-xs font-medium text-primary">Cântico</p>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            {song.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {song.mainArtist} ·{" "}
            {song.bank === "official" ? "Repertório Oficial" : "Músicas Externas"}
            {song.originalKey ? ` · Tom original ${song.originalKey}` : ""}
          </p>
          {song.chordsUrl ? (
            <a
              href={song.chordsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2"
            >
              Cifra{song.chordsVerified ? " · verificada" : ""}
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </header>

        <section aria-label="Versões" className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Versões
          </h2>
          {song.versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Sem versões cadastradas.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {song.versions.map((version, index) => (
                <div
                  key={version.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {version.label ??
                        (index === 0 ? "Original" : "Versão")}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {version.performer ?? song.mainArtist}
                    </p>
                  </div>
                  <a
                    href={version.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2 px-2 shrink-0"
                  >
                    Ouvir
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="pt-4 border-t border-border text-xs text-muted-foreground">
          Página pública somente de leitura.
        </p>
      </div>
    </main>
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
