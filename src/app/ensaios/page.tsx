import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { CalendarClock, Repeat2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { RehearsalForm } from "@/components/rehearsals/rehearsal-form";
import { RehearsalItem } from "@/components/rehearsals/rehearsal-item";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireWorshipModule } from "@/lib/auth/session";
import { getUsersList } from "@/lib/events/queries";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { getRehearsals } from "@/lib/rehearsals/queries";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Ensaios",
    "Quadro de ensaios fixos e extraordinários com participantes.",
  );
}

async function RehearsalsView() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireWorshipModule("rehearsals");
  const scope = user.isSuborganization ? user.activeOrganizationId : null;
  const [data, users] = await Promise.all([
    getRehearsals(user.organizationId, scope),
    getUsersList(user.activeOrganizationId),
  ]);
  const canManageFixed =
    user.role === "master" || user.role === "admin" || user.role === "leader";
  const canManageExtraordinary = canManageFixed || user.role === "minister";
  const fixedOptions = data.fixed.map((item) => ({
    id: item.id,
    name: item.name,
    weekday: item.weekday,
    startTime: item.startTime,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Ensaios"
        description="Organize os ensaios semanais e pontuais do ministério de Louvor. Ensaios fixos substituídos ficam assinalados até à data do ensaio que os substitui."
      />

      <section aria-label="Ensaios fixos" className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <Repeat2 className="size-4 text-primary" aria-hidden="true" />
              Quadro de ensaios fixos
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Ensaios semanais regulares. Só líderes e administradores os podem
              criar ou alterar.
            </p>
          </div>
          <span className="chip shrink-0 font-mono tabular-nums">
            {data.fixed.length}
          </span>
        </div>
        {data.fixed.length === 0 ? (
          <p className="surface px-4 py-6 text-sm text-muted-foreground">
            Ainda não existem ensaios fixos definidos.
          </p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {data.fixed.map((item) => (
              <RehearsalItem
                key={item.id}
                rehearsal={item}
                users={users}
                fixedOptions={fixedOptions}
                canEdit={canManageFixed}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-label="Ensaios extraordinários" className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <CalendarClock
                className="size-4 text-primary"
                aria-hidden="true"
              />
              Próximos ensaios extraordinários
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Ensaios pontuais agendados por ministros, líderes ou
              administradores.
            </p>
          </div>
          <span className="chip shrink-0 font-mono tabular-nums">
            {data.extraordinary.length}
          </span>
        </div>
        {data.extraordinary.length === 0 ? (
          <p className="surface px-4 py-6 text-sm text-muted-foreground">
            Sem ensaios extraordinários agendados.
          </p>
        ) : (
          <div className="space-y-3">
            {data.extraordinary.map((item) => (
              <RehearsalItem
                key={item.id}
                rehearsal={item}
                users={users}
                fixedOptions={fixedOptions}
                canEdit={canManageExtraordinary}
              />
            ))}
          </div>
        )}
      </section>

      {canManageFixed ? (
        <section
          aria-label="Novo ensaio fixo"
          className="surface space-y-4 p-5 sm:p-6"
        >
          <div>
            <h2 className="section-title">Novo ensaio fixo</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Fica fixo no quadro semanal de ensaios.
            </p>
          </div>
          <RehearsalForm kind="fixed" fixedOptions={fixedOptions} />
        </section>
      ) : null}

      {canManageExtraordinary ? (
        <section
          aria-label="Novo ensaio extraordinário"
          className="surface space-y-4 p-5 sm:p-6"
        >
          <div>
            <h2 className="section-title">Novo ensaio extraordinário</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Pode substituir temporariamente um ensaio fixo. Os membros da
              organização recebem uma notificação.
            </p>
          </div>
          <RehearsalForm
            kind="extraordinary"
            users={users}
            fixedOptions={fixedOptions}
          />
        </section>
      ) : null}
    </div>
  );
}

export const instant = false;

export default function RehearsalsPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <RehearsalsView />
      </Suspense>
    </AppShell>
  );
}
