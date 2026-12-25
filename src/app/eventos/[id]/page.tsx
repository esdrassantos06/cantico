import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  Copy,
  Link2,
  ListMusic,
  Music2,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { AddSongPanel } from "@/components/events/add-song-panel";
import { EventMinisterForm } from "@/components/events/event-minister-form";
import { EventSongRow } from "@/components/events/event-song-row";
import { SortableSetlist } from "@/components/events/sortable-setlist";
import { PageHeader } from "@/components/ui/page-header";
import { EventDetailPageSkeleton } from "@/components/ui/skeletons";
import {
  deleteEventAction,
  duplicateEventAction,
  removeEventMinisterAction,
  setEventStatusFormAction,
  substituteEventMinisterAction,
} from "@/app/eventos/actions";
import {
  createEventShareFormAction,
  revokeEventShareFormAction,
} from "@/app/eventos/share-actions";
import { requireUser } from "@/lib/auth/session";
import { parsePublicEnv } from "@/lib/env";
import {
  canManageEventSetlist,
  canViewEventStatus,
} from "@/lib/events/access";
import {
  formatEventDate,
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
} from "@/lib/events/policy";
import { getEventDetail, getUsersList } from "@/lib/events/queries";
import {
  getSongsByBank,
  getUserPreferredKeys,
} from "@/lib/repertoire/queries";
import { getActiveEventShare } from "@/lib/sharing/queries";
import { publicEventPath } from "@/lib/sharing/policy";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Evento",
  "Detalhes do evento, setlist, equipe e escala de ministros.",
);

export const instant = false;

async function EventDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventDetailView id={id} />;
}

async function EventDetailView({ id }: { id: string }) {
  "use cache: private";
  cacheLife("minutes");

  const currentUser = await requireUser();
  const event = await getEventDetail(id);
  if (!event || !canViewEventStatus(event.status, currentUser.role)) notFound();

  const isAdmin = currentUser.role === "admin";
  const canEditSetlist = await canManageEventSetlist(event.id, currentUser);
  const [officialSongs, externalSongs, users, preferredKeys, activeShare] =
    await Promise.all([
      canEditSetlist ? getSongsByBank("official") : Promise.resolve([]),
      canEditSetlist ? getSongsByBank("external") : Promise.resolve([]),
      isAdmin ? getUsersList() : Promise.resolve([]),
      getUserPreferredKeys(currentUser.id),
      isAdmin ? getActiveEventShare(event.id) : Promise.resolve(null),
    ]);
  const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const allSongs = [...officialSongs, ...externalSongs];
  const numbered = event.songs.filter((item) => item.category === "numbered");
  const special = (category: (typeof SPECIAL_CATEGORIES)[number]) =>
    event.songs.find((item) => item.category === category) ?? null;

  return (
    <div className="stagger-enter space-y-8">
      <PageHeader
        back={{ href: "/eventos", label: "Eventos" }}
        badge={
          <span
            className={
              event.status === "finalized"
                ? "chip bg-accent text-accent-foreground"
                : "chip"
            }
          >
            {event.status === "finalized" ? "Publicado" : "Rascunho"}
          </span>
        }
        title={event.name}
        meta={
          <p className="font-mono text-sm text-muted-foreground tabular-nums">
            {formatEventDate(event.eventDate)}
            {event.startTime ? ` · ${event.startTime}` : ""}
            {event.responsibleName ? ` · Resp. ${event.responsibleName}` : ""}
          </p>
        }
        actions={
          isAdmin ? (
            <>
              <Link
                href={`/eventos/${event.id}/editar`}
                prefetch
                className="btn btn-outline btn-sm"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                Editar dados
              </Link>
              <form action={duplicateEventAction}>
                <input type="hidden" name="eventId" value={event.id} />
                <button type="submit" className="btn btn-secondary btn-sm">
                  <Copy className="size-3.5" aria-hidden="true" />
                  Duplicar sem data
                </button>
              </form>
              <form action={setEventStatusFormAction}>
                <input type="hidden" name="eventId" value={event.id} />
                <input
                  type="hidden"
                  name="status"
                  value={event.status === "finalized" ? "draft" : "finalized"}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  {event.status === "finalized"
                    ? "Guardar como rascunho"
                    : "Finalizar escala"}
                </button>
              </form>
            </>
          ) : undefined
        }
      />

      {isAdmin ? (
        <section aria-label="Link público" className="surface space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-title flex items-center gap-2">
              <Link2 className="size-4 text-primary" aria-hidden="true" />
              Link público
            </h2>
            {event.status === "finalized" && activeShare ? (
              <span className="chip bg-accent text-accent-foreground">
                Somente leitura
              </span>
            ) : null}
          </div>
          {event.status !== "finalized" ? (
            <p className="text-sm text-muted-foreground">
              Finalize a escala para criar o link público.
            </p>
          ) : activeShare ? (
            <div className="space-y-3">
              <input
                readOnly
                aria-label="Link público do evento"
                value={`${appUrl}${publicEventPath(activeShare.token)}`}
                className="h-11 w-full rounded-lg border border-input bg-background px-3.5 font-mono text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={publicEventPath(activeShare.token)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Abrir link público
                </Link>
                <form action={createEventShareFormAction}>
                  <input type="hidden" name="eventId" value={event.id} />
                  <button type="submit" className="btn btn-outline btn-sm">
                    Gerar novo link
                  </button>
                </form>
                <form action={revokeEventShareFormAction}>
                  <input type="hidden" name="eventId" value={event.id} />
                  <button type="submit" className="btn btn-danger btn-sm">
                    Revogar link
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <form action={createEventShareFormAction}>
              <input type="hidden" name="eventId" value={event.id} />
              <button type="submit" className="btn btn-primary btn-sm">
                Criar link público
              </button>
            </form>
          )}
        </section>
      ) : null}

      <section aria-label="Equipe escalada" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <Users className="size-4 text-primary" aria-hidden="true" />
            Equipe e atribuições
          </h2>
          <span className="chip font-mono tabular-nums">
            {event.ministers.length}
          </span>
        </div>
        <div className="surface space-y-4 p-4 sm:p-5">
          {event.ministers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum membro escalado ainda.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {event.ministers.map((minister) => (
                <div
                  key={minister.id}
                  className="flex min-h-14 items-center justify-between gap-3 py-3 first:pt-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {minister.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {minister.assignment}
                      {minister.isMinister ? " · Ministro" : ""}
                    </p>
                  </div>
                  {isAdmin ? (
                    <form action={removeEventMinisterAction}>
                      <input type="hidden" name="eventId" value={event.id} />
                      <input
                        type="hidden"
                        name="userId"
                        value={minister.userId}
                      />
                      <button
                        type="submit"
                        aria-label={`Remover ${minister.name} da equipe`}
                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </form>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          {isAdmin ? (
            <div className="space-y-4 border-t border-border pt-4">
              <EventMinisterForm eventId={event.id} users={users} />
              {event.ministers.length > 0 &&
              users.some(
                (userOption) =>
                  !event.ministers.some(
                    (minister) => minister.userId === userOption.id,
                  ),
              ) ? (
                <form
                  action={substituteEventMinisterAction}
                  className="space-y-3 border-t border-border pt-4"
                >
                  <input type="hidden" name="eventId" value={event.id} />
                  <p className="meta-label">Substituir membro</p>
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] sm:items-center">
                    <select
                      name="fromUserId"
                      required
                      aria-label="Membro a substituir"
                      className="h-11 w-full rounded-lg border border-input bg-background pl-3 text-xs"
                    >
                      {event.ministers.map((minister) => (
                        <option key={minister.userId} value={minister.userId}>
                          {minister.name} · {minister.assignment}
                        </option>
                      ))}
                    </select>
                    <span className="hidden text-xs text-muted-foreground sm:block">
                      por
                    </span>
                    <select
                      name="toUserId"
                      required
                      aria-label="Novo membro"
                      className="h-11 w-full rounded-lg border border-input bg-background pl-3 text-xs"
                    >
                      {users
                        .filter(
                          (userOption) =>
                            !event.ministers.some(
                              (minister) =>
                                minister.userId === userOption.id,
                            ),
                        )
                        .map((userOption) => (
                          <option key={userOption.id} value={userOption.id}>
                            {userOption.name}
                          </option>
                        ))}
                    </select>
                    <button type="submit" className="btn btn-secondary btn-sm">
                      Substituir
                    </button>
                  </div>
                </form>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <section aria-label="Setlist numerado" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <ListMusic className="size-4 text-primary" aria-hidden="true" />
            Setlist numerado
          </h2>
          <span className="chip font-mono tabular-nums">
            {numbered.length}/10
          </span>
        </div>
        {numbered.length === 0 ? (
          <div className="surface px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhuma música numerada adicionada.
            </p>
          </div>
        ) : canEditSetlist ? (
          <div className="surface px-4 sm:px-5">
            <SortableSetlist eventId={event.id} items={numbered} />
          </div>
        ) : (
          <div className="surface divide-y divide-border px-4 sm:px-5">
            {numbered.map((item, index) => (
              <EventSongRow
                key={item.id}
                eventId={event.id}
                item={item}
                label={String(item.position ?? index + 1)}
                canEdit={false}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-label="Categorias especiais" className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <Music2 className="size-4 text-primary" aria-hidden="true" />
          Categorias especiais
        </h2>
        <div className="surface divide-y divide-border px-4 sm:px-5">
          {SPECIAL_CATEGORIES.map((category) => {
            const item = special(category);
            return item ? (
              <EventSongRow
                key={category}
                eventId={event.id}
                item={item}
                label={SETLIST_CATEGORY_LABELS[category]}
                canEdit={canEditSetlist}
              />
            ) : (
              <div
                key={category}
                className="flex min-h-14 items-center gap-3 py-3.5"
              >
                <span className="w-16 shrink-0 text-[10px] leading-tight font-semibold tracking-wide text-muted-foreground uppercase">
                  {SETLIST_CATEGORY_LABELS[category]}
                </span>
                <span className="text-xs text-muted-foreground">
                  Slot disponível
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {canEditSetlist ? (
        <section
          aria-label="Adicionar músicas ao setlist"
          className="space-y-3"
        >
          <h2 className="section-title">Adicionar música</h2>
          <div className="surface p-4 sm:p-5">
            <AddSongPanel
              eventId={event.id}
              songs={allSongs}
              preferredKeys={preferredKeys}
            />
          </div>
        </section>
      ) : null}

      {isAdmin ? (
        <section
          aria-label="Zona de risco"
          className="rounded-2xl border border-destructive/20 bg-destructive/4 p-5 space-y-3"
        >
          <h2 className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <AlertTriangle className="size-4" aria-hidden="true" />
            Excluir evento
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Remove o evento, a equipe e o setlist associados.
          </p>
          <form action={deleteEventAction}>
            <input type="hidden" name="eventId" value={event.id} />
            <button type="submit" className="btn btn-danger btn-sm">
              <Trash2 className="size-3.5" aria-hidden="true" />
              Excluir evento
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<EventDetailPageSkeleton />}>
        <EventDetailContent params={params} />
      </Suspense>
    </AppShell>
  );
}
