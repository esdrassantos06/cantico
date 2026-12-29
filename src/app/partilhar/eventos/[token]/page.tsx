import { Suspense } from "react";
import type { Metadata } from "next";
import { CalendarPlus, Music2 } from "lucide-react";
import { PrintButton } from "@/components/sharing/print-button";
import { EmptyState } from "@/components/ui/empty-state";
import { EventSchedule } from "@/components/events/event-schedule";
import { MeetingSummary } from "@/components/events/meeting-summary";
import { PageHeader } from "@/components/ui/page-header";
import { PublicPageSkeleton } from "@/components/ui/skeletons";
import { PublicShell } from "@/components/sharing/public-shell";
import { formatEventDate } from "@/lib/events/policy";
import { getPublicEventByToken } from "@/lib/sharing/queries";
import { publicEventPath } from "@/lib/sharing/policy";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const event = await getPublicEventByToken(token);
  if (!event) {
    return buildPageMetadata(
      "Escala partilhada",
      "Escala partilhada com equipa, atribuições e setlist.",
    );
  }

  return buildPageMetadata(
    event.name,
    `Escala de ${formatEventDate(event.eventDate)} com equipa, atribuições e setlist.`,
    {
      brandName: event.organizationName,
      brandLogoUrl:
        event.organizationLogoLargeUrl ?? event.organizationLogoSmallUrl,
      faviconUrl: event.organizationFaviconUrl,
    },
  );
}

async function PublicEventContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const event = await getPublicEventByToken(token);

  if (!event) {
    return (
      <PublicShell>
        <EmptyState
          icon={Music2}
          titleAs="h1"
          title="Link inválido ou revogado"
          description="Este link público não está disponível. Peça um novo link ao administrador."
        />
      </PublicShell>
    );
  }

  return (
    <PublicShell
      brandName={event.organizationName}
      brandLogoSmallUrl={event.organizationLogoSmallUrl}
      brandLogoLargeUrl={event.organizationLogoLargeUrl}
      brandLogoSmallInvertTheme={event.organizationLogoSmallInvertTheme}
      brandLogoLargeInvertTheme={event.organizationLogoLargeInvertTheme}
      brandHideName={event.organizationHideBrandName}
    >
      <div className="space-y-8">
        <PageHeader
          badge={
            <span className="chip bg-accent text-accent-foreground">
              Escala partilhada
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
            <>
              <a
                href={`${publicEventPath(token)}/calendario.ics`}
                className="btn btn-secondary btn-sm no-print"
              >
                <CalendarPlus className="size-3.5" aria-hidden="true" />
                Adicionar ao calendário
              </a>
              <PrintButton />
            </>
          }
        />
        {event.meetingSummary.length > 0 ? (
          <MeetingSummary blocks={event.meetingSummary} />
        ) : null}
        <EventSchedule ministers={event.ministers} songs={event.songs} />
      </div>
    </PublicShell>
  );
}

export default function PublicEventPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<PublicPageSkeleton />}>
      <PublicEventContent params={params} />
    </Suspense>
  );
}
