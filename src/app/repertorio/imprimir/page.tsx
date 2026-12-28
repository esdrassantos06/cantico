import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Printer } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { PrintButton } from "@/components/sharing/print-button";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireModule } from "@/lib/auth/session";
import { parseServerEnv } from "@/lib/env";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { formatEventDate } from "@/lib/events/policy";
import { formatBpm } from "@/lib/repertoire/policy";
import { getSongsByBank } from "@/lib/repertoire/queries";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";
import type { SongWithVersions } from "@/lib/repertoire/types";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Imprimir repertório",
    "Lista imprimível do repertório oficial e das músicas externas.",
  );
}

function SongList({
  title,
  description,
  songs,
}: {
  title: string;
  description: string;
  songs: SongWithVersions[];
}) {
  return (
    <section className="space-y-3 break-inside-avoid">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {songs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sem músicas.</p>
      ) : (
        <ol className="divide-y divide-border rounded-xl border border-border">
          {songs.map((song, index) => (
            <li key={song.id} className="flex gap-3 px-3.5 py-2.5 text-sm">
              <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{song.title}</p>
                <p className="text-xs text-muted-foreground">
                  {song.mainArtist}
                  {song.originalKey ? ` · Tom ${song.originalKey}` : ""}
                  {song.bpm ? ` · ${formatBpm(song.bpm)}` : ""}
                  {song.tags && song.tags.length > 0
                    ? ` · ${song.tags.map((tag) => tag.name).join(", ")}`
                    : ""}
                </p>
              </div>
              {song.versions[0] ? (
                <span className="max-w-[40%] truncate text-[10px] text-muted-foreground">
                  {song.versions[0].url}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

async function PrintView() {
  const user = await requireModule("repertoire");
  const limit = await consumeRateLimit(
    `repertoire-print:${user.id}`,
    RATE_LIMIT_RULES.repertoirePrint,
  );
  if (!limit.allowed) {
    return (
      <div className="surface p-6 text-sm text-muted-foreground">
        {rateLimitErrorMessage(limit.retryAfterSeconds ?? 60)}
      </div>
    );
  }
  const [official, external] = await Promise.all([
    getSongsByBank("official", user.organizationId),
    getSongsByBank("external", user.organizationId),
  ]);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: parseServerEnv().APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return (
    <div className="space-y-8">
      <PageHeader
        back={{ href: "/repertorio", label: "Repertório" }}
        title="Repertório para impressão"
        description={`${user.organizationName} · ${formatEventDate(today)} · ${official.length + external.length} músicas`}
        actions={
          <div className="flex items-center gap-2 no-print">
            <PrintButton label="Imprimir ou guardar em PDF" />
            <Link
              href="/repertorio"
              prefetch
              className="btn btn-outline btn-sm"
            >
              Voltar
            </Link>
          </div>
        }
      />
      <div className="space-y-8">
        <SongList
          title="Repertório Oficial"
          description="Músicas usadas nos eventos da organização."
          songs={official}
        />
        <SongList
          title="Músicas Externas"
          description="Fora do repertório oficial, usadas pontualmente em eventos."
          songs={external}
        />
      </div>
      <p className="no-print flex items-center gap-1.5 text-xs text-muted-foreground">
        <Printer className="size-3.5" aria-hidden="true" />A rota de impressão
        esconde navegação, botões e campos.
      </p>
    </div>
  );
}

export const instant = false;

export default function PrintRepertoirePage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <PrintView />
      </Suspense>
    </AppShell>
  );
}
