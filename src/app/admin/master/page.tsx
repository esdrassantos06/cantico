import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { asc, count, eq, isNull } from "drizzle-orm";
import { Building2, Crown, ExternalLink, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { OrganizationCreateForm } from "@/components/admin/organization-create-form";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireMaster } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization, organizationMember, user } from "@/lib/db/schema";
import { ORGANIZATION_KIND_LABELS } from "@/lib/organizations/labels";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Admin master",
  "Área exclusiva do admin master: organizações principais e administradores globais.",
);

async function MasterView() {
  "use cache: private";
  cacheLife("minutes");

  await requireMaster();
  const db = getDb();
  const [masters, roots, memberCounts, subCounts] = await Promise.all([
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
      })
      .from(organization)
      .where(isNull(organization.parentId))
      .orderBy(asc(organization.name)),
    db
      .select({ organizationId: organizationMember.organizationId, value: count() })
      .from(organizationMember)
      .groupBy(organizationMember.organizationId),
    db
      .select({ parentId: organization.parentId, value: count() })
      .from(organization)
      .groupBy(organization.parentId),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin master"
        description="Área exclusiva do admin master. Vê e gere todas as organizações principais, suborganizações e administradores globais."
        badge={
          <span className="chip bg-primary text-primary-foreground">
            <Crown className="size-3.5" aria-hidden="true" />
            Acesso global
          </span>
        }
      />

      <section
        id="nova-organizacao"
        aria-label="Nova organização principal"
        className="surface space-y-3 p-5 sm:p-6"
      >
        <div>
          <h2 className="section-title flex items-center gap-2">
            <Building2 className="size-4 text-primary" aria-hidden="true" />
            Nova organização principal
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Cria uma igreja, banda ou projeto independente com o seu próprio
            repertório, eventos, membros e configurações.
          </p>
        </div>
        <OrganizationCreateForm />
      </section>

      <section
        id="organizacoes"
        aria-label="Organizações principais"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title">Organizações principais</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {roots.length}{" "}
              {roots.length === 1
                ? "organização principal registada"
                : "organizações principais registadas"}
              . Abra para configurar, apagar ou gerir suborganizações.
            </p>
          </div>
          <Link
            href="/admin/organizacoes"
            prefetch
            className="btn btn-secondary btn-sm"
          >
            Gerir organizações
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {roots.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Ainda não existem organizações principais.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {roots.map((root) => {
              const members =
                memberCounts.find((row) => row.organizationId === root.id)
                  ?.value ?? 0;
              const subs =
                subCounts.find((row) => row.parentId === root.id)?.value ?? 0;
              return (
                <li
                  key={root.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{root.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {ORGANIZATION_KIND_LABELS[
                        root.kind as keyof typeof ORGANIZATION_KIND_LABELS
                      ] ?? root.kind}{" "}
                      · {members} {members === 1 ? "membro" : "membros"} ·{" "}
                      {subs} {subs === 1 ? "suborganização" : "suborganizações"}
                    </p>
                  </div>
                  <Link
                    href="/admin/organizacoes"
                    prefetch
                    className="btn btn-outline btn-sm shrink-0"
                  >
                    Abrir configurações
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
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
            <p className="mt-1 text-xs text-muted-foreground">
              {masters.length}{" "}
              {masters.length === 1
                ? "admin master"
                : "admins master"}{" "}
              com acesso a todas as organizações e suborganizações. Atribua ou
              remova este papel em Membros e suborganizações.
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
        <ul className="divide-y divide-border rounded-xl border border-border">
          {masters.map((master) => (
            <li key={master.id} className="px-3.5 py-3">
              <p className="text-sm font-medium">{master.name}</p>
              <p className="text-xs text-muted-foreground">{master.email}</p>
            </li>
          ))}
        </ul>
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
