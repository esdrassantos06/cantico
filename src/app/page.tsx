import { Suspense } from "react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import {
  Building2,
  CalendarDays,
  ChevronRight,
  ExternalLink,
  Music2,
} from "lucide-react";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import {
  EscaladoBadge,
  MinisterBadge,
} from "@/components/events/assignment-badges";
import { AppShell } from "@/components/layout/app-shell";
import { HomeAvatarCard } from "@/components/home/home-avatar-card";
import { HomeExtras } from "@/components/home/home-extras";
import { HomeFirstSteps } from "@/components/home/home-first-steps";
import { HomeQuickActions } from "@/components/home/home-quick-actions";
import { RemindersBanner } from "@/components/home/reminders-banner";
import { HomeReveal } from "@/components/motion/home-reveal";
import { OrganizationExitButton } from "@/components/organizations/organization-exit-button";
import { OrganizationLauncher } from "@/components/organizations/organization-launcher";
import { EmptyState } from "@/components/ui/empty-state";
import { HomePageSkeleton } from "@/components/ui/skeletons";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";
import { ORGANIZATION_KIND_LABELS } from "@/lib/organizations/labels";
import { requireUser } from "@/lib/auth/session";
import { parseServerEnv } from "@/lib/env";
import {
  EVENT_STATUS_LABELS,
  formatEventDate,
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
} from "@/lib/events/policy";
import { getEventDetail, getUpcomingAgendaEvents } from "@/lib/events/queries";
import { getUserAvatar } from "@/lib/avatar/queries";
import { buildHomeFirstSteps } from "@/lib/home/first-steps";
import { canUseWorshipTools } from "@/lib/organizations/ministry";
import { getUserBio } from "@/lib/profile/queries";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Início",
    "Consulte a sua próxima escala, eventos da igreja e atalhos do ministério de louvor.",
  );
}

function getTodayInAppTimezone(): string {
  const timeZone = parseServerEnv().APP_TIMEZONE;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatWeekdayDate(eventDate: string): string {
  const date = new Date(`${eventDate}T12:00:00Z`);
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  })
    .format(date)
    .replace(".", "");
}

async function HomeContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const [avatarConfig, bio] = await Promise.all([
    getUserAvatar(user.id),
    getUserBio(user.id),
  ]);
  const canManage =
    user.role === "master" || user.role === "admin" || user.role === "leader";
  const firstSteps = buildHomeFirstSteps({
    modules: user.enabledModules,
    role: user.role,
  });
  const hasEvents =
    user.enabledModules.includes("events") ||
    user.enabledModules.includes("agenda");
  const hasRepertoire = user.enabledModules.includes("repertoire");
  const hasAgenda = user.enabledModules.includes("agenda");
  const hasNotifications = user.enabledModules.includes("notifications");
  const scope = user.isSuborganization ? user.activeOrganizationId : null;
  const isWorshipContext = canUseWorshipTools(user);
  const showRehearsals =
    isWorshipContext && user.enabledModules.includes("rehearsals");

  if (!user.isSuborganization) {
    const root =
      user.organizations.find(
        (organization) => organization.id === user.activeOrganizationId,
      ) ?? null;
    const suborganizations = user.organizations
      .filter(
        (organization) => organization.parentId === user.activeOrganizationId,
      )
      .sort((left, right) => left.name.localeCompare(right.name));
    return (
      <HomeReveal>
        <HomeAvatarCard
          name={user.name}
          bio={bio}
          avatarConfig={avatarConfig}
        />
        <HomeFirstSteps userId={user.id} steps={firstSteps} />
        <OrganizationLauncher
          root={root}
          suborganizations={suborganizations}
          canManage={canManage}
        />
        <HomeQuickActions
          modules={user.enabledModules}
          canManage={canManage}
          includeRehearsals={false}
          heading="Atalhos da organização"
        />
        <div className="space-y-5">
          <div className="space-y-1">
            <h2 className="section-title">Organização</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Aviso, dízimos e ofertas e presença online da organização
              principal.
            </p>
          </div>
          <HomeExtras
            organizationId={user.organizationId}
            suborganizationId={null}
            currentUserId={user.id}
            canManage={canManage}
            canAddToRepertoire={
              canManage && user.enabledModules.includes("repertoire")
            }
            showRehearsals={false}
            showSuggestions={false}
          />
        </div>
      </HomeReveal>
    );
  }
  const events = hasEvents
    ? await getUpcomingAgendaEvents(
        user.id,
        canManage,
        getTodayInAppTimezone(),
        user.organizationId,
        scope,
      )
    : [];
  const nextEvent = events[0] ?? null;
  const nextDetail =
    nextEvent && hasRepertoire
      ? await getEventDetail(nextEvent.id, user.organizationId, scope)
      : null;
  const otherEvents = events.slice(1);
  const numbered =
    nextDetail?.songs.filter((item) => item.category === "numbered") ?? [];
  const specials =
    nextDetail?.songs
      .filter((item) =>
        SPECIAL_CATEGORIES.includes(
          item.category as (typeof SPECIAL_CATEGORIES)[number],
        ),
      )
      .sort((left, right) => {
        const order: Record<string, number> = {
          offering: 1,
          communion: 2,
          post_word: 3,
        };
        return order[left.category] - order[right.category];
      }) ?? [];

  const firstModuleLink = hasEvents
    ? {
        href: canManage ? "/eventos/novo" : "/eventos",
        label: canManage ? "Criar evento" : "Abrir eventos",
      }
    : hasRepertoire
      ? { href: "/repertorio", label: "Abrir repertório" }
      : null;

  return (
    <HomeReveal>
      <HomeAvatarCard name={user.name} bio={bio} avatarConfig={avatarConfig} />
      <HomeFirstSteps userId={user.id} steps={firstSteps} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="meta-label flex items-center gap-1.5">
            <Building2 className="size-3.5" aria-hidden="true" />
            {user.isSuborganization
              ? "Suborganização"
              : ORGANIZATION_KIND_LABELS[user.organizationKind]}
          </p>
          <p className="truncate text-lg font-semibold tracking-[-0.02em]">
            {user.organizationName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {user.isSuborganization ? (
            <OrganizationExitButton rootOrganizationId={user.organizationId} />
          ) : null}
          <Link
            href="/organizacoes"
            prefetch
            className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-primary transition-colors hover:text-primary/80"
          >
            Ver todas as organizações
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {nextEvent ? (
        <section
          aria-label={hasRepertoire ? "Próxima escala" : "Próximo evento"}
          className="surface p-5 sm:p-6"
          style={{ viewTransitionName: "home-stage" }}
        >
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {nextEvent.assignment ? (
                <EscaladoBadge assignment={nextEvent.assignment} />
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                  <span
                    className="size-1.5 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  {EVENT_STATUS_LABELS[nextEvent.status]}
                </span>
              )}
              {nextEvent.isMinister ? <MinisterBadge /> : null}
            </div>

            <h1 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-balance sm:text-4xl">
              <Link
                href={`/eventos/${nextEvent.id}`}
                prefetch
                className="rounded-md transition-opacity hover:opacity-80"
              >
                {nextEvent.name}
              </Link>
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <CalendarDays className="size-4" aria-hidden="true" />
                {formatWeekdayDate(nextEvent.eventDate)}
                {nextEvent.startTime ? ` · ${nextEvent.startTime}` : ""}
              </span>
              {nextEvent.responsibleName ? (
                <span>Resp. {nextEvent.responsibleName}</span>
              ) : null}
            </div>

            <div className="pt-1">
              <Link
                href={`/eventos/${nextEvent.id}`}
                prefetch
                className="btn btn-primary btn-sm"
              >
                {hasRepertoire ? "Ver escala" : "Ver evento"}
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label={hasEvents ? "Próximo evento" : "Início"}
          className="space-y-4"
          style={{ viewTransitionName: "home-stage" }}
        >
          {hasEvents ? (
            <EmptyState
              icon={CalendarDays}
              titleAs="h1"
              title={
                hasRepertoire ? "Sem escalas futuras" : "Sem eventos futuros"
              }
              description={
                canManage
                  ? "Crie um evento para começar a organizar o próximo encontro."
                  : "Quando um líder ou administrador publicar um evento, ele aparece aqui."
              }
              action={
                <Link
                  href={
                    canManage
                      ? "/eventos/novo"
                      : hasAgenda
                        ? "/agenda"
                        : "/eventos"
                  }
                  prefetch
                  className="btn btn-brand btn-sm"
                >
                  {canManage
                    ? "Criar evento"
                    : hasAgenda
                      ? "Abrir agenda"
                      : "Abrir eventos"}
                </Link>
              }
            />
          ) : hasRepertoire ? (
            <EmptyState
              icon={Music2}
              titleAs="h1"
              title="Repertório pronto para consultar"
              description="Esta organização não tem eventos ativos, mas pode consultar músicas, versões e tons no repertório."
              action={
                <Link
                  href="/repertorio"
                  prefetch
                  className="btn btn-brand btn-sm"
                >
                  Abrir repertório
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={Building2}
              titleAs="h1"
              title={`Bem-vindo a ${user.organizationName}`}
              description="Use o menu para aceder aos módulos ativos desta organização."
              action={
                firstModuleLink ? (
                  <Link
                    href={firstModuleLink.href}
                    prefetch
                    className="btn btn-brand btn-sm"
                  >
                    {firstModuleLink.label}
                  </Link>
                ) : undefined
              }
            />
          )}
        </section>
      )}

      {nextEvent && hasRepertoire ? (
        <section aria-label="Setlist da próxima escala" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <Music2 className="size-4 text-primary" aria-hidden="true" />
              Setlist
            </h2>
            <Link
              href={`/eventos/${nextEvent.id}`}
              prefetch
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-primary transition-colors hover:text-primary/80"
            >
              Abrir evento
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {numbered.length === 0 && specials.length === 0 ? (
            <div className="surface px-4 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                Setlist ainda sem músicas.
              </p>
            </div>
          ) : (
            <div className="surface divide-y divide-border overflow-hidden">
              {numbered.map((song) => (
                <div
                  key={song.id}
                  className="flex min-h-14 items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                      {song.position ?? "-"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium">
                        {song.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {song.versionLabel ?? song.mainArtist}
                        {song.versionPerformer
                          ? ` · ${song.versionPerformer}`
                          : ""}
                        {song.songBank === "external" ? " · Externa" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                      {song.musicalKey ?? "-"}
                    </span>
                    <SongBpmBadge bpm={song.bpm} />
                    <a
                      href={song.versionUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Ouvir ${song.title}`}
                      className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
              {specials.map((song) => (
                <div
                  key={song.id}
                  className="flex min-h-14 items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-17 shrink-0 text-[11px] font-semibold tracking-wide text-primary uppercase">
                      {SETLIST_CATEGORY_LABELS[song.category]}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {song.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {song.versionLabel ?? song.mainArtist}
                        {song.versionPerformer
                          ? ` · ${song.versionPerformer}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                      {song.musicalKey ?? "-"}
                    </span>
                    <SongBpmBadge bpm={song.bpm} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {otherEvents.length > 0 ? (
        <section aria-label="Próximos eventos" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Próximos eventos
            </h2>
            {hasAgenda ? (
              <Link
                href="/agenda"
                prefetch
                className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-primary transition-colors hover:text-primary/80"
              >
                Ver agenda
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          <div className="surface divide-y divide-border overflow-hidden">
            {otherEvents.map((item) => (
              <Link
                key={item.id}
                href={`/eventos/${item.id}`}
                prefetch
                className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {formatEventDate(item.eventDate)}
                    {item.startTime ? ` · ${item.startTime}` : ""}
                  </p>
                </div>
                {item.assignment ? (
                  <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
                    <EscaladoBadge assignment={item.assignment} />
                    {item.isMinister ? <MinisterBadge /> : null}
                  </div>
                ) : (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {EVENT_STATUS_LABELS[item.status]}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <HomeExtras
        organizationId={user.organizationId}
        suborganizationId={scope}
        currentUserId={user.id}
        canManage={canManage}
        canAddToRepertoire={
          canManage && user.enabledModules.includes("repertoire")
        }
        showRehearsals={showRehearsals}
        showSuggestions={isWorshipContext}
      />

      {hasNotifications ? <RemindersBanner /> : null}
    </HomeReveal>
  );
}

export const instant = false;

export default function HomePage() {
  return (
    <AppShell>
      <Suspense fallback={<HomePageSkeleton />}>
        <HomeContent />
      </Suspense>
    </AppShell>
  );
}
