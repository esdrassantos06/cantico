import { Suspense } from "react";
import Link from "next/link";
import { EditSongPageSkeleton } from "@/components/ui/skeletons";
import { notFound } from "next/navigation";

export const instant = false;
import {ExternalLink, Trash2} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SongEditForm } from "@/components/repertoire/song-edit-form";
import { VersionAddForm } from "@/components/repertoire/version-add-form";
import {
  deleteSongAction,
  deleteVersionAction,
} from "@/app/repertorio/actions";
import { requireAdmin } from "@/lib/auth/session";
import { getSongById } from "@/lib/repertoire/queries";
import { publicSongPath } from "@/lib/sharing/policy";

async function EditSongContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const song = await getSongById(id);
  if (!song) notFound();

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-border space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Editar música
        </h1>
        <p className="text-sm text-muted-foreground">
          {song.title} · {song.bank === "official" ? "Oficial" : "Externas"}
        </p>
        <Link
          href={publicSongPath(song.id)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex text-xs font-medium text-primary hover:underline py-1"
        >
          Ver página pública
        </Link>
      </div>

      <section aria-label="Dados da música">
        <SongEditForm
          id={song.id}
          bank={song.bank}
          title={song.title}
          mainArtist={song.mainArtist}
          originalKey={song.originalKey}
          chordsUrl={song.chordsUrl}
          chordsVerified={song.chordsVerified}
        />
      </section>

      <section aria-label="Versões" className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Versões ({song.versions.length})
        </h2>
        <div className="divide-y divide-border">
          {song.versions.map((version, versionIndex) => (
            <div
              key={version.id}
              className="flex items-center justify-between gap-3 py-3.5"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {version.label ??
                    (versionIndex === 0 ? "Original" : "Versão")}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {version.performer ?? song.mainArtist}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={version.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center size-11 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  aria-label={`Ouvir ${version.label ?? (versionIndex === 0 ? "Original" : "Versão")}`}
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
                <form action={deleteVersionAction}>
                  <input type="hidden" name="songId" value={song.id} />
                  <input type="hidden" name="versionId" value={version.id} />
                  <button
                    type="submit"
                    aria-label={`Remover versão ${version.label ?? (versionIndex === 0 ? "Original" : "Versão")}`}
                    className="inline-flex items-center justify-center size-11 rounded-full text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
        <div className="pt-2">
          <VersionAddForm songId={song.id} />
        </div>
      </section>

      <section
        aria-label="Zona de risco"
        className="pt-6 border-t border-border space-y-3"
      >
        <h2 className="text-sm font-medium text-muted-foreground">
          Excluir música
        </h2>
        <p className="text-xs text-muted-foreground">
          Remove a música, todas as versões e preferências de tom associadas.
        </p>
        <form action={deleteSongAction}>
          <input type="hidden" name="songId" value={song.id} />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 text-destructive px-4 text-xs font-medium min-h-11 hover:bg-destructive/20 transition-colors"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Excluir música
          </button>
        </form>
      </section>
    </div>
  );
}

export default function EditSongPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <Suspense
        fallback={<EditSongPageSkeleton />}
      >
        <EditSongContent params={params} />
      </Suspense>
    </AppShell>
  );
}
