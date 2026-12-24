import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {Copy, Pencil, Trash2} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { AddSongPanel } from "@/components/events/add-song-panel";
import { EventMinisterForm } from "@/components/events/event-minister-form";
import { EventSongRow } from "@/components/events/event-song-row";
import { SortableSetlist } from "@/components/events/sortable-setlist";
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
import { canManageEventSetlist } from "@/lib/events/access";
import {
  formatEventDate,
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
} from "@/lib/events/policy";
import {
  getEventDetail,
  getUsersList,
} from "@/lib/events/queries";
import {
  getSongsByBank,
  getUserPreferredKeys,
} from "@/lib/repertoire/queries";
import { getActiveEventShare } from "@/lib/sharing/queries";
import { publicEventPath } from "@/lib/sharing/policy";

export const instant = false;

async function EventDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const currentUser = await requireUser();
  const { id } = await params;
  const event = await getEventDetail(id);
  if (!event) notFound();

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
    <div className="space-y-8">
      <div className="pb-5 border-b border-border space-y-4">
        <div className="space-y-1">
          <Link
            href="/eventos"
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Eventos
          </Link>
          <p
            className={
              event.status === "finalized"
                ? "text-xs font-medium text-primary"
                : "text-xs font-medium text-muted-foreground"
            }
          >
            {event.status === "finalized" ? "Publicado" : "Rascunho"}
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            {event.name}
          </h1>
          <p className="text-sm text-muted-foreground font-mono tabular-nums">
            {formatEventDate(event.eventDate)}
            {event.startTime ? ` · ${event.startTime}` : ""}
            {event.responsibleName
              ? ` · Resp. ${event.responsibleName}`
              : ""}
          </p>
        </div>

        {isAdmin ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/eventos/${event.id}/editar`}
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Editar dados
            </Link>
            <form action={duplicateEventAction}>
              <input type="hidden" name="eventId" value={event.id} />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
              >
                <Copy className="size-3.5" aria-hidden="true" />
                Duplicar sem data
              </button>
            </form>
            <form action={setEventStatusFormAction}>
              <input type="hidden" name="eventId" value={event.id} />
              <input
                type="hidden"
                name="status"
                value={
                  event.status === "finalized" ? "draft" : "finalized"
                }
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-3.5 text-xs font-medium min-h-11 hover:opacity-90 transition-opacity"
              >
                {event.status === "finalized"
                  ? "Guardar como rascunho"
                  : "Finalizar escala"}
              </button>
            </form>
          </div>
        ) : null}
      </div>

      {isAdmin ? (
        <section aria-label="Link público" className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Link público
          </h2>
          {event.status !== "finalized" ? (
            <p className="text-sm text-muted-foreground">
              Finalize a escala para criar o link público.
            </p>
          ) : activeShare ? (
            <div className="space-y-2">
              <input
                readOnly
                aria-label="Link público do evento"
                value={`${appUrl}${publicEventPath(activeShare.token)}`}
                className="w-full h-11 rounded-lg border border-input bg-background px-3.5 text-xs font-mono text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={publicEventPath(activeShare.token)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
                >
                  Abrir link público
                </Link>
                <form action={createEventShareFormAction}>
                  <input type="hidden" name="eventId" value={event.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
                  >
                    Gerar novo link
                  </button>
                </form>
                <form action={revokeEventShareFormAction}>
                  <input type="hidden" name="eventId" value={event.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 text-destructive px-3.5 text-xs font-medium min-h-11 hover:bg-destructive/20 transition-colors"
                  >
                    Revogar link
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <form action={createEventShareFormAction}>
              <input type="hidden" name="eventId" value={event.id} />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-4 text-xs font-medium min-h-11 hover:opacity-90 transition-opacity"
              >
                Criar link público
              </button>
            </form>
          )}
        </section>
      ) : null}

      <section aria-label="Equipe escalada" className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Equipe e atribuições
        </h2>
        {event.ministers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum membro escalado ainda.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {event.ministers.map((minister) => (
              <div
                key={minister.id}
                className="flex items-center justify-between gap-3 py-3 min-h-12"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {minister.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {minister.assignment}
                    {minister.isMinister ? " · Ministro" : ""}
                  </p>
                </div>
                {isAdmin ? (
                  <form action={removeEventMinisterAction}>
                    <input type="hidden" name="eventId" value={event.id} />
                    <input type="hidden" name="userId" value={minister.userId} />
                    <button
                      type="submit"
                      aria-label={`Remover ${minister.name} da equipe`}
                      className="inline-flex items-center justify-center size-11 rounded-full text-destructive hover:bg-destructive/10 transition-colors"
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
          <div className="pt-2 space-y-4">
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
                className="space-y-2 pt-3 border-t border-border"
              >
                <p className="text-sm font-medium">Substituir membro</p>
                <input type="hidden" name="eventId" value={event.id} />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    name="fromUserId"
                    required
                    aria-label="Membro a substituir"
                    className="h-11 rounded-lg border border-input bg-background px-3 text-xs"
                  >
                    {event.ministers.map((minister) => (
                      <option key={minister.userId} value={minister.userId}>
                        {minister.name} · {minister.assignment}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-muted-foreground">por</span>
                  <select
                    name="toUserId"
                    required
                    aria-label="Novo membro"
                    className="h-11 rounded-lg border border-input bg-background px-3 text-xs"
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
                  <button
                    type="submit"
                    className="inline-flex items-center rounded-full bg-secondary px-4 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
                  >
                    Substituir
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        ) : null}
      </section>

      <section aria-label="Setlist numerado" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Setlist numerado ({numbered.length}/10)
          </h2>
        </div>
        {numbered.length === 0 ? (
          <p className="text-sm text-muted-foreground py-2">
            Nenhuma música numerada adicionada.
          </p>
        ) : canEditSetlist ? (
          <SortableSetlist eventId={event.id} items={numbered} />
        ) : (
          <div className="divide-y divide-border">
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

      <section aria-label="Categorias especiais" className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          Categorias especiais
        </h2>
        <div className="divide-y divide-border">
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
                className="flex items-center gap-3 py-3.5 min-h-14"
              >
                <span className="text-xs font-medium text-primary w-20 shrink-0">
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
        <section aria-label="Adicionar músicas ao setlist" className="space-y-3 pt-2 border-t border-border">
          <h2 className="text-sm font-medium text-muted-foreground">
            Adicionar música
          </h2>
          <AddSongPanel
            eventId={event.id}
            songs={allSongs}
            preferredKeys={preferredKeys}
          />
        </section>
      ) : null}

      {isAdmin ? (
        <section
          aria-label="Zona de risco"
          className="pt-6 border-t border-border space-y-3"
        >
          <h2 className="text-sm font-medium text-muted-foreground">
            Excluir evento
          </h2>
          <p className="text-xs text-muted-foreground">
            Remove o evento, a equipe e o setlist associados.
          </p>
          <form action={deleteEventAction}>
            <input type="hidden" name="eventId" value={event.id} />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 text-destructive px-4 text-xs font-medium min-h-11 hover:bg-destructive/20 transition-colors"
            >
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
