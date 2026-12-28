import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  Link2,
  ListMusic,
  Music2,
  Pencil,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import {
  EventCancelForm,
  EventDeleteForm,
  EventDuplicateForm,
  EventStatusForm,
  EventSubstituteForm,
} from "@/components/events/event-admin-forms";
import {
  EventAvailabilityPanel,
  type AvailabilityState,
} from "@/components/events/event-availability-panel";
import { EventMinisterForm } from "@/components/events/event-minister-form";
import { EventMinisterRow } from "@/components/events/event-minister-row";
import { EventSongRow } from "@/components/events/event-song-row";
import { EventSetlistReviewPanel } from "@/components/events/event-setlist-review-panel";
import { PageHeader } from "@/components/ui/page-header";
import { EventDetailPageSkeleton } from "@/components/ui/skeletons";
import { EventShareControls } from "@/components/events/event-share-controls";
import { requireUser } from "@/lib/auth/session";
import { PrintButton } from "@/components/sharing/print-button";
import {
  canManageEventSetlist,
  canViewEventStatus,
  isEventMinister,
} from "@/lib/events/access";
import { isSetlistApprover } from "@/lib/events/setlist-approval";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  MEETING_TYPE_LABELS,
  formatEventDate,
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
} from "@/lib/events/policy";
import {
  getEventDetail,
  getEventSetlistReview,
  getUsersList,
} from "@/lib/events/queries";
import { getSongsByBank, getUserPreferredKeys } from "@/lib/repertoire/queries";
import { getActiveEventShare } from "@/lib/sharing/queries";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { parseServerEnv } from "@/lib/env";

const SortableSetlist = dynamic(
  () =>
    import("@/components/events/sortable-setlist").then(
      (mod) => mod.SortableSetlist,
    ),
  {
    loading: () => (
      <div
        role="status"
        aria-busy="true"
        aria-label="A carregar setlist editável"
        className="space-y-3 py-3"
      >
        <div aria-hidden="true" className="skeleton-shimmer h-14 rounded-lg" />
        <div aria-hidden="true" className="skeleton-shimmer h-14 rounded-lg" />
      </div>
    ),
  },
);

const AddSongPanel = dynamic(
  () =>
    import("@/components/events/add-song-panel").then(
      (mod) => mod.AddSongPanel,
    ),
  {
    loading: () => (
      <div
        role="status"
        aria-busy="true"
        aria-label="A carregar formulário de adicionar música"
        className="space-y-4"
      >
        <div aria-hidden="true" className="skeleton-shimmer h-11 rounded-xl" />
        <div aria-hidden="true" className="skeleton-shimmer h-11 rounded-lg" />
        <div aria-hidden="true" className="skeleton-shimmer h-32 rounded-xl" />
      </div>
    ),
  },
);

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Evento",
    "Detalhes do evento, setlist, equipa e escala de ministros.",
  );
}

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
  const includePendingSetlist =
    isSetlistApprover(currentUser.role) ||
    (await isEventMinister(id, currentUser.id));
  const event = await getEventDetail(
    id,
    currentUser.organizationId,
    currentUser.isSuborganization ? currentUser.activeOrganizationId : null,
    { includePendingSetlist },
  );
  if (!event || !canViewEventStatus(event.status, currentUser.role)) notFound();

  const isAdmin =
    currentUser.role === "master" ||
    currentUser.role === "admin" ||
    currentUser.role === "leader";
  const canEditSetlist = await canManageEventSetlist(event.id, currentUser);
  const [
    officialSongs,
    externalSongs,
    users,
    preferredKeys,
    activeShare,
    setlistReview,
  ] = await Promise.all([
    canEditSetlist
      ? getSongsByBank("official", currentUser.organizationId)
      : Promise.resolve([]),
    canEditSetlist
      ? getSongsByBank("external", currentUser.organizationId)
      : Promise.resolve([]),
    isAdmin ? getUsersList(currentUser.organizationId) : Promise.resolve([]),
    getUserPreferredKeys(currentUser.id),
    isAdmin ? getActiveEventShare(event.id) : Promise.resolve(null),
    getEventSetlistReview(event.id),
  ]);
  const allSongs = [...officialSongs, ...externalSongs];
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: parseServerEnv().APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const myUnavailability =
    event.unavailabilities.find((item) => item.userId === currentUser.id) ??
    null;
  const isScheduled = event.ministers.some(
    (minister) => minister.userId === currentUser.id,
  );
  const isMeeting = event.eventType === "meeting";
  const isTechnicalRehearsal = event.meetingType === "technical_rehearsal";
  const availabilityState: AvailabilityState | null =
    event.status === "finalized" && event.eventDate >= today
      ? myUnavailability?.substitutedAt
        ? "substituted"
        : myUnavailability
          ? "unavailable"
          : isScheduled
            ? "available"
            : null
      : null;
  const unavailableByUser = new Map(
    event.unavailabilities
      .filter((item) => !item.substitutedAt)
      .map((item) => [item.userId, item]),
  );
  const substitutableMinisters = event.ministers
    .filter(
      (minister): minister is typeof minister & { userId: string } =>
        !minister.isGuest && Boolean(minister.userId),
    )
    .map((minister) => ({
      ...minister,
      userId: minister.userId,
      unavailable:
        Boolean(minister.userId) &&
        unavailableByUser.has(minister.userId as string),
    }));
  const numbered = event.songs.filter((item) => item.category === "numbered");
  const special = (category: (typeof SPECIAL_CATEGORIES)[number]) =>
    event.songs.find((item) => item.category === category) ?? null;

  return (
    <div className="space-y-8">
      <PageHeader
        back={{ href: "/eventos", label: "Eventos" }}
        badge={
          <span
            className={
              event.status === "finalized"
                ? "chip bg-accent text-accent-foreground"
                : event.status === "cancelled"
                  ? "chip bg-destructive/10 text-destructive"
                  : "chip"
            }
          >
            {EVENT_STATUS_LABELS[event.status]}
          </span>
        }
        title={event.name}
        meta={
          <p className="font-mono text-sm text-muted-foreground tabular-nums">
            {event.eventType === "meeting" && event.meetingType
              ? `${EVENT_TYPE_LABELS.meeting} · ${MEETING_TYPE_LABELS[event.meetingType]} · `
              : ""}
            {formatEventDate(event.eventDate)}
            {event.startTime ? ` · ${event.startTime}` : ""}
            {event.responsibleName ? ` · Resp. ${event.responsibleName}` : ""}
          </p>
        }
        actions={
          isAdmin ? (
            <>
              {event.status !== "cancelled" ? (
                <>
                  <Link
                    href={`/eventos/${event.id}/editar`}
                    prefetch
                    className="btn btn-outline btn-sm"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Editar dados
                  </Link>
                  <EventDuplicateForm eventId={event.id} />
                  <EventStatusForm eventId={event.id} status={event.status} />
                  {event.status === "finalized" ? (
                    <EventCancelForm
                      eventId={event.id}
                      eventName={event.name}
                    />
                  ) : null}
                </>
              ) : null}
              <PrintButton label="Imprimir evento" />
            </>
          ) : (
            <PrintButton label="Imprimir evento" />
          )
        }
      />

      {availabilityState ? (
        <EventAvailabilityPanel
          eventId={event.id}
          eventName={event.name}
          eventDate={event.eventDate}
          state={availabilityState}
        />
      ) : null}

      {setlistReview && (isAdmin || canEditSetlist) ? (
        <EventSetlistReviewPanel
          eventId={event.id}
          requestedByName={setlistReview.requestedByName}
          requestedAt={setlistReview.requestedAt}
          canReview={isAdmin}
        />
      ) : null}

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
          {event.status === "cancelled" ? (
            <p className="text-sm text-muted-foreground">
              Evento cancelado. O link público não está disponível.
            </p>
          ) : event.status !== "finalized" ? (
            <p className="text-sm text-muted-foreground">
              Finalize a escala para criar o link público.
            </p>
          ) : (
            <EventShareControls
              eventId={event.id}
              eventName={event.name}
              hasActiveShare={Boolean(activeShare)}
            />
          )}
        </section>
      ) : null}

      <section aria-label="Equipa escalada" className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <Users className="size-4 text-primary" aria-hidden="true" />
              Equipa e atribuições
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Membros escalados para este evento, com os respetivos instrumentos
              ou funções. Para editar ou remover, use os ícones de cada linha.
            </p>
          </div>
          <span className="chip shrink-0 font-mono tabular-nums">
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
                <EventMinisterRow
                  key={minister.id}
                  eventId={event.id}
                  minister={minister}
                  canEdit={isAdmin}
                  unavailable={
                    Boolean(minister.userId) &&
                    unavailableByUser.has(minister.userId as string)
                  }
                />
              ))}
            </div>
          )}

          {isAdmin ? (
            <div className="space-y-4 border-t border-border pt-4">
              <EventMinisterForm
                eventId={event.id}
                users={users}
                existingMinisters={event.ministers
                  .filter(
                    (
                      minister,
                    ): minister is typeof minister & { userId: string } =>
                      !minister.isGuest && Boolean(minister.userId),
                  )
                  .map((minister) => ({
                    userId: minister.userId,
                    assignment: minister.assignment,
                    isMinister: minister.isMinister,
                  }))}
              />
              {event.ministers.length > 0 &&
              users.some(
                (userOption) =>
                  !event.ministers.some(
                    (minister) => minister.userId === userOption.id,
                  ),
              ) ? (
                <EventSubstituteForm
                  eventId={event.id}
                  ministers={substitutableMinisters}
                  users={users.filter(
                    (userOption) =>
                      !event.ministers.some(
                        (minister) => minister.userId === userOption.id,
                      ),
                  )}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {!isMeeting || isTechnicalRehearsal ? (
        <>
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
              <div className="surface divide-y divide-border px-4 sm:px-5">
                {[1, 2, 3, 4].map((position) => (
                  <div
                    key={position}
                    className="flex min-h-14 items-center gap-3 py-3.5"
                  >
                    <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                      {position}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Posição disponível por defeito. Adicione uma música abaixo
                      até 10.
                    </span>
                  </div>
                ))}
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
        </>
      ) : null}

      {canEditSetlist && (!isMeeting || isTechnicalRehearsal) ? (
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
            Eliminar evento
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Remove o evento, a equipa e o setlist associados.
          </p>
          <EventDeleteForm eventId={event.id} />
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
