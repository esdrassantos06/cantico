import { Suspense } from "react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ExternalLink,
  Layers,
  Pencil,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SongEditForm } from "@/components/repertoire/song-edit-form";
import { VersionAddForm } from "@/components/repertoire/version-add-form";
import { PageHeader } from "@/components/ui/page-header";
import { EditSongPageSkeleton } from "@/components/ui/skeletons";
import {
  deleteSongAction,
  deleteVersionAction,
} from "@/app/repertorio/actions";
import { requireAdmin } from "@/lib/auth/session";
import { getSongById } from "@/lib/repertoire/queries";
import { publicSongPath } from "@/lib/sharing/policy";

export const instant = false;

async function EditSongContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditSongView id={id} />;
}

async function EditSongView({ id }: { id: string }) {
  "use cache: private";
  cacheLife("minutes");

  await requireAdmin();
  const song = await getSongById(id);
  if (!song) notFound();

  return (
    <div className="space-y-8">
      <PageHeader
        back={{ href: "/repertorio", label: "Repertório" }}
        title="Editar música"
        description={`${song.title} · ${song.bank === "official" ? "Oficial" : "Externas"}`}
        badge={
          <span className="chip bg-accent text-accent-foreground">
            {song.bank === "official" ? "Oficial" : "Externas"}
          </span>
        }
        actions={
          <Link
            href={publicSongPath(song.id)}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm"
          >
            Ver página pública
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        }
      />

      <section aria-label="Dados da música" className="surface p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <Pencil className="size-4 text-primary" aria-hidden="true" />
          <h2 className="section-title">Dados da música</h2>
        </div>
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
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <Layers className="size-4 text-primary" aria-hidden="true" />
            Versões
          </h2>
          <span className="chip font-mono tabular-nums">
            {song.versions.length}
          </span>
        </div>
        <div className="surface px-4 sm:px-5">
          {song.versions.length === 0 ? (
            <p className="py-5 text-center text-sm text-muted-foreground">
              Nenhuma versão cadastrada ainda.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {song.versions.map((version, versionIndex) => (
                <div
                  key={version.id}
                  className="flex min-h-16 items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {version.label ??
                        (versionIndex === 0 ? "Original" : "Versão")}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {version.performer ?? song.mainArtist}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <a
                      href={version.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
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
                        className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section aria-label="Adicionar versão" className="surface space-y-4 p-5 sm:p-6">
        <h2 className="section-title">Adicionar versão</h2>
        <VersionAddForm songId={song.id} />
      </section>

      <section
        aria-label="Zona de risco"
        className="space-y-3 rounded-2xl border border-destructive/20 bg-destructive/4 p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          Excluir música
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Remove a música, todas as versões e preferências de tom associadas.
        </p>
        <form action={deleteSongAction}>
          <input type="hidden" name="songId" value={song.id} />
          <button type="submit" className="btn btn-danger btn-sm">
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
      <Suspense fallback={<EditSongPageSkeleton />}>
        <EditSongContent params={params} />
      </Suspense>
    </AppShell>
  );
}
