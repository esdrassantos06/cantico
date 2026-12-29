import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { DateField } from "@/components/ui/form-controls";
import { fieldClassName } from "@/components/ui/form-field";
import { requireAdmin } from "@/lib/auth/session";
import { AUDIT_PAGE_SIZE_VALUE, listAuditLogs } from "@/lib/security/audit";
import { parsePageParam } from "@/lib/pagination";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Auditoria",
    "Registo de ações administrativas e de utilizadores.",
  );
}

type AuditSearchParams = {
  action?: string;
  entity?: string;
  from?: string;
  to?: string;
  page?: string;
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function AuditContent({
  searchParams,
}: {
  searchParams: Promise<AuditSearchParams>;
}) {
  return <AuditView searchParams={searchParams} />;
}

async function AuditView({
  searchParams,
}: {
  searchParams: Promise<AuditSearchParams>;
}) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const action = first(params.action).trim();
  const entity = first(params.entity).trim();
  const from = first(params.from).trim();
  const to = first(params.to).trim();
  const page = parsePageParam(first(params.page));
  const result = await listAuditLogs(
    {
      action,
      entityType: entity,
      from,
      to,
      page,
    },
    admin.organizationId,
  );

  function pageHref(nextPage: number): string {
    const query = new URLSearchParams();
    if (action) query.set("action", action);
    if (entity) query.set("entity", entity);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    query.set("page", String(nextPage));
    return `/admin/auditoria?${query.toString()}`;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Auditoria"
        description="Consulte quem alterou dados sensíveis e quando. O histórico é mantido durante o período de retenção configurado."
      />

      <section aria-label="Filtros de auditoria" className="surface p-5">
        <form
          noValidate
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <label className="space-y-1.5 text-xs font-medium">
            <span>Ação</span>
            <input
              name="action"
              defaultValue={action}
              placeholder="event.update"
              className={fieldClassName}
            />
          </label>
          <label className="space-y-1.5 text-xs font-medium">
            <span>Entidade</span>
            <input
              name="entity"
              defaultValue={entity}
              placeholder="event"
              className={fieldClassName}
            />
          </label>
          <label className="space-y-1.5 text-xs font-medium">
            <span>De</span>
            <DateField name="from" defaultValue={from} />
          </label>
          <label className="space-y-1.5 text-xs font-medium">
            <span>Até</span>
            <DateField name="to" defaultValue={to} />
          </label>
          <button type="submit" className="btn btn-primary">
            Filtrar
          </button>
        </form>
      </section>

      <section aria-label="Registos" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Registos
          </h2>
          <span className="chip font-mono tabular-nums">
            {result.items.length}
          </span>
        </div>
        {result.items.length === 0 ? (
          <div className="surface px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhum registo encontrado para estes filtros.
            </p>
          </div>
        ) : (
          <div className="surface divide-y divide-border px-4 sm:px-5">
            {result.items.map((item) => (
              <article key={item.id} className="space-y-2 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs font-semibold">
                    {item.action}
                  </p>
                  <time
                    dateTime={item.createdAt.toISOString()}
                    className="font-mono text-[11px] text-muted-foreground tabular-nums"
                  >
                    {item.createdAt.toLocaleString("pt-PT")}
                  </time>
                </div>
                <p className="text-xs text-muted-foreground">
                  {item.entityType}
                  {item.entityId ? ` · ${item.entityId}` : ""}
                  {item.actorName ? ` · ${item.actorName}` : " · Sistema"}
                  {item.ip ? ` · ${item.ip}` : ""}
                </p>
                {item.metadata ? (
                  <details className="text-xs">
                    <summary className="cursor-pointer text-muted-foreground">
                      Metadados
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded-lg bg-secondary p-3 font-mono text-[11px] whitespace-pre-wrap">
                      {JSON.stringify(item.metadata, null, 2)}
                    </pre>
                  </details>
                ) : null}
              </article>
            ))}
          </div>
        )}
        {result.items.length > 0 || page > 1 ? (
          <nav
            aria-label="Paginação da auditoria"
            className="flex items-center justify-between gap-2"
          >
            {page > 1 ? (
              <Link
                href={pageHref(page - 1)}
                prefetch
                className="btn btn-outline btn-sm"
              >
                Anterior
              </Link>
            ) : (
              <span />
            )}
            <span className="text-xs text-muted-foreground">
              Página {page} · {AUDIT_PAGE_SIZE_VALUE} por página
            </span>
            {result.hasNext ? (
              <Link
                href={pageHref(page + 1)}
                prefetch
                className="btn btn-outline btn-sm"
              >
                Seguinte
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </section>
    </div>
  );
}

export const instant = false;

export default function AuditPage({
  searchParams,
}: {
  searchParams: Promise<AuditSearchParams>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <AuditContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
