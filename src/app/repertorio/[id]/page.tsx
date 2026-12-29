import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ExternalLink, Layers, Pencil } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DeleteSongForm } from "@/components/repertoire/delete-song-form";
import { SongEditForm } from "@/components/repertoire/song-edit-form";
import { VersionAddForm } from "@/components/repertoire/version-add-form";
import { VersionEditRow } from "@/components/repertoire/version-edit-row";
import { SongTagsForm } from "@/components/repertoire/song-tags-form";
import { PageHeader } from "@/components/ui/page-header";
import { EditSongPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader, requireModule } from "@/lib/auth/session";
import { getSongById, getSongTags } from "@/lib/repertoire/queries";
import { publicSongPath } from "@/lib/sharing/policy";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Editar música",
    "Gerencie dados, versões, tons e cifra da música.",
  );
}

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

  await requireModule("repertoire");
  const admin = await requireLeader();
  const song = await getSongById(id, admin.organizationId);
  if (!song) notFound();
  const tags = await getSongTags(admin.organizationId);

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
        />
      </section>

      <section aria-label="Tags" className="surface space-y-3 p-5 sm:p-6">
        <h2 className="section-title">Tags</h2>
        <SongTagsForm
          songId={song.id}
          tags={tags}
          initialTagIds={song.tags.map((tag) => tag.id)}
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
              Nenhuma versão registada ainda.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {song.versions.map((version, versionIndex) => (
                <VersionEditRow
                  key={version.id}
                  songId={song.id}
                  mainArtist={song.mainArtist}
                  version={{
                    ...version,
                    originalKey:
                      version.originalKey ??
                      (versionIndex === 0 ? song.originalKey : null),
                    bpm: version.bpm ?? (versionIndex === 0 ? song.bpm : null),
                    chordsUrl:
                      version.chordsUrl ??
                      (versionIndex === 0 ? song.chordsUrl : null),
                    chordsVerified: version.chordsUrl
                      ? version.chordsVerified
                      : versionIndex === 0
                        ? song.chordsVerified
                        : false,
                  }}
                  versionIndex={versionIndex}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        aria-label="Adicionar versão"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <h2 className="section-title">Adicionar versão</h2>
        <VersionAddForm songId={song.id} />
      </section>

      <section
        aria-label="Zona de risco"
        className="space-y-3 rounded-2xl border border-destructive/20 bg-destructive/4 p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          Eliminar música
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Remove a música, todas as versões e preferências de tom associadas.
        </p>
        <DeleteSongForm songId={song.id} />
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
