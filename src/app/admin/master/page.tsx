import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { Building2, Crown, Plus, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MasterOrganizationsList } from "@/components/admin/master-organizations-list";
import { OrganizationCreateDialog } from "@/components/admin/organization-create-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireMaster } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization, organizationMember, user } from "@/lib/db/schema";
import { buildMasterOverview } from "@/lib/organizations/master-overview";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Admin master",
    "Área exclusiva do admin master: organizações principais e administradores globais.",
  );
}

async function MasterView() {
  "use cache: private";
  cacheLife("minutes");

  const currentMaster = await requireMaster();
  const db = getDb();
  const [masters, organizationRows, memberCounts, masterMemberships] =
    await Promise.all([
      db
        .select({ id: user.id, name: user.name, email: user.email })
        .from(user)
        .where(eq(user.isMasterAdmin, true))
        .orderBy(asc(user.name)),
      db
        .select({
          id: organization.id,
          name: organization.name,
          kind: organization.kind,
          parentId: organization.parentId,
          enabledModules: organization.enabledModules,
        })
        .from(organization),
      db
        .select({
          organizationId: organizationMember.organizationId,
          value: count(),
        })
        .from(organizationMember)
        .groupBy(organizationMember.organizationId),
      db
        .select({ organizationId: organizationMember.organizationId })
        .from(organizationMember)
        .where(eq(organizationMember.userId, currentMaster.id)),
    ]);
  const overview = buildMasterOverview({
    organizations: organizationRows,
    memberCounts,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin master"
        description="Gere todas as organizações, os seus módulos e quem tem acesso global."
        badge={
          <span className="chip bg-primary text-primary-foreground">
            <Crown className="size-3.5" aria-hidden="true" />
            Acesso global
          </span>
        }
        meta={
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="chip tabular-nums">
              {overview.roots.length}{" "}
              {overview.roots.length === 1
                ? "organização principal"
                : "organizações principais"}
            </span>
            <span className="chip tabular-nums">
              {overview.totalSuborganizations}{" "}
              {overview.totalSuborganizations === 1
                ? "suborganização"
                : "suborganizações"}
            </span>
            <span className="chip tabular-nums">
              {overview.totalMembers}{" "}
              {overview.totalMembers === 1 ? "membro" : "membros"}
            </span>
            <span className="chip tabular-nums">
              {masters.length}{" "}
              {masters.length === 1 ? "admin master" : "admins master"}
            </span>
          </div>
        }
        actions={
          <Link
            href="#nova-organizacao"
            prefetch
            className="btn btn-primary btn-sm"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Nova organização
          </Link>
        }
      />

      <section
        id="organizacoes"
        aria-label="Organizações principais"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <Building2 className="size-4 text-primary" aria-hidden="true" />
              Organizações principais
            </h2>
            <p className="mt-1 max-w-prose text-xs leading-relaxed text-muted-foreground">
              Abre o contexto de uma organização para trabalhar nela ou entra
              nas configurações para editar dados, módulos e suborganizações.
            </p>
          </div>
          <Link
            href="/admin/organizacoes"
            prefetch
            className="btn btn-secondary btn-sm"
          >
            Gerir todas
          </Link>
        </div>
        <MasterOrganizationsList
          organizations={overview.roots}
          activeOrganizationId={currentMaster.activeOrganizationId}
          visibleOrganizationIds={masterMemberships.map(
            (row) => row.organizationId,
          )}
        />
      </section>

      <section
        id="admin-masters"
        aria-label="Administradores globais"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <Crown className="size-4 text-primary" aria-hidden="true" />
              Administradores globais
            </h2>
            <p className="mt-1 max-w-prose text-xs leading-relaxed text-muted-foreground">
              Têm acesso a todas as organizações e suborganizações. Pode optar
              por aparecer ou não como membro em cada organização; ocultar não
              retira o acesso global. Atribui ou remove este papel em Membros e
              suborganizações.
            </p>
          </div>
          <Link
            href="/admin/membros"
            prefetch
            className="btn btn-secondary btn-sm"
          >
            <Users className="size-3.5" aria-hidden="true" />
            Gerir papéis
          </Link>
        </div>
        {masters.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Ainda não existem administradores globais registados.
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {masters.map((master) => {
              const isCurrent = master.id === currentMaster.id;
              return (
                <li
                  key={master.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium wrap-break-word">
                        {master.name}
                      </p>
                      {isCurrent ? (
                        <span className="chip bg-accent text-accent-foreground">
                          Você
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs break-all text-muted-foreground">
                      {master.email}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        id="nova-organizacao"
        aria-label="Nova organização principal"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div>
          <h2 className="section-title flex items-center gap-2">
            <Plus className="size-4 text-primary" aria-hidden="true" />
            Nova organização principal
          </h2>
          <p className="mt-1 max-w-prose text-xs leading-relaxed text-muted-foreground">
            Cria uma igreja, banda ou projeto independente com o seu próprio
            repertório, eventos, membros e configurações.
          </p>
        </div>
        <OrganizationCreateDialog />
      </section>
    </div>
  );
}

export const instant = false;

export default function AdminMasterPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <MasterView />
      </Suspense>
    </AppShell>
  );
}
