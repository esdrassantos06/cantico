import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import {
  BarChart3,
  CalendarDays,
  Music2,
  TrendingUp,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  event,
  eventSong,
  organizationMember,
  song,
  user,
} from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Estatísticas",
    "Resumo de membros, músicas, eventos e repertório mais usado.",
  );
}

function todayInTimeZone(): string {
  const timeZone = parseServerEnv().APP_TIMEZONE;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Administradores",
  leader: "Líderes",
  minister: "Ministros",
  member: "Membros",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Rascunhos",
  finalized: "Publicados",
  cancelled: "Cancelados",
};

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="surface flex items-center gap-3 p-4">
      <span
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function Breakdown({
  title,
  rows,
  emptyLabel,
}: {
  title: string;
  rows: { label: string; value: number }[];
  emptyLabel: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="surface space-y-3 p-5">
      <h2 className="section-title">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li key={row.label} className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-medium">{row.label}</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {row.value}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(row.value / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function StatsView() {
  "use cache: private";
  cacheLife({ stale: 30, revalidate: 120, expire: 300 });

  const admin = await requireAdmin();
  const db = getDb();
  const orgId = admin.organizationId;
  const today = todayInTimeZone();

  const [
    roleRows,
    bankRows,
    statusRows,
    upcomingRows,
    topSongRows,
    memberTotalRows,
  ] = await Promise.all([
    db
      .select({ role: organizationMember.role, value: count() })
      .from(organizationMember)
      .where(eq(organizationMember.organizationId, orgId))
      .groupBy(organizationMember.role),
    db
      .select({ bank: song.bank, value: count() })
      .from(song)
      .where(eq(song.organizationId, orgId))
      .groupBy(song.bank),
    db
      .select({ status: event.status, value: count() })
      .from(event)
      .where(eq(event.organizationId, orgId))
      .groupBy(event.status),
    db
      .select({ value: count() })
      .from(event)
      .where(
        and(
          eq(event.organizationId, orgId),
          eq(event.status, "finalized"),
          gte(event.eventDate, today),
        ),
      ),
    db
      .select({
        title: eventSong.title,
        mainArtist: eventSong.mainArtist,
        uses: count(),
      })
      .from(eventSong)
      .innerJoin(event, eq(event.id, eventSong.eventId))
      .where(
        and(
          eq(event.organizationId, orgId),
          eq(event.status, "finalized"),
          eq(eventSong.songBank, "official"),
        ),
      )
      .groupBy(eventSong.songId, eventSong.title, eventSong.mainArtist)
      .orderBy(desc(sql`count(*)`))
      .limit(8),
    db
      .select({ value: count() })
      .from(organizationMember)
      .innerJoin(user, eq(user.id, organizationMember.userId))
      .where(eq(organizationMember.organizationId, orgId)),
  ]);

  const roleMap = new Map<string, number>(
    roleRows.map((row) => [row.role, row.value]),
  );
  const bankMap = new Map(bankRows.map((row) => [row.bank, row.value]));
  const statusMap = new Map<string, number>(
    statusRows.map((row) => [row.status, row.value]),
  );
  const totalSongs =
    (bankMap.get("official") ?? 0) + (bankMap.get("external") ?? 0);
  const totalEvents = statusRows.reduce((sum, row) => sum + row.value, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estatísticas"
        description={`Veja o resumo de membros, músicas e eventos de ${admin.organizationName}. Os dados podem demorar alguns minutos a atualizar.`}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Membros ativos"
          value={memberTotalRows[0]?.value ?? 0}
          icon={<Users className="size-4.5" />}
        />
        <StatCard
          label="Músicas no repertório"
          value={totalSongs}
          icon={<Music2 className="size-4.5" />}
        />
        <StatCard
          label="Eventos registados"
          value={totalEvents}
          icon={<CalendarDays className="size-4.5" />}
        />
        <StatCard
          label="Próximos eventos publicados"
          value={upcomingRows[0]?.value ?? 0}
          icon={<BarChart3 className="size-4.5" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Breakdown
          title="Membros por papel"
          emptyLabel="Sem membros registados."
          rows={["admin", "leader", "minister", "member"].map((role) => ({
            label: ROLE_LABELS[role] ?? role,
            value: roleMap.get(role) ?? 0,
          }))}
        />
        <Breakdown
          title="Músicas por banco"
          emptyLabel="Sem músicas registadas."
          rows={[
            { label: "Oficial", value: bankMap.get("official") ?? 0 },
            { label: "Externas", value: bankMap.get("external") ?? 0 },
          ]}
        />
        <Breakdown
          title="Eventos por estado"
          emptyLabel="Sem eventos registados."
          rows={["finalized", "draft", "cancelled"].map((status) => ({
            label: STATUS_LABELS[status] ?? status,
            value: statusMap.get(status) ?? 0,
          }))}
        />
        <section className="surface space-y-3 p-5">
          <h2 className="section-title flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" aria-hidden="true" />
            Músicas mais usadas em eventos publicados
          </h2>
          {topSongRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ainda não há músicas em eventos publicados.
            </p>
          ) : (
            <ol className="divide-y divide-border">
              {topSongRows.map((row, index) => (
                <li
                  key={`${row.title}-${row.mainArtist}`}
                  className="flex items-center gap-3 py-2 text-sm"
                >
                  <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{row.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {row.mainArtist}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {row.uses}x
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

export const instant = false;

export default function AdminStatsPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <StatsView />
      </Suspense>
    </AppShell>
  );
}
