"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Search, Settings2, X } from "lucide-react";
import { EnterOrganizationButton } from "@/components/admin/enter-organization-button";
import { MasterVisibilityToggle } from "@/components/admin/master-visibility-toggle";
import { ORGANIZATION_KIND_LABELS } from "@/lib/organizations/labels";
import { MODULE_LABELS } from "@/lib/organizations/modules";
import type { MasterOverviewOrganization } from "@/lib/organizations/master-overview";

function kindLabel(kind: string): string {
  return (
    ORGANIZATION_KIND_LABELS[kind as keyof typeof ORGANIZATION_KIND_LABELS] ??
    kind
  );
}

export function MasterOrganizationsList({
  organizations,
  activeOrganizationId,
  visibleOrganizationIds,
}: {
  organizations: MasterOverviewOrganization[];
  activeOrganizationId: string;
  visibleOrganizationIds: string[];
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalizedQuery) return organizations;
    return organizations.filter((organization) =>
      [
        organization.name,
        kindLabel(organization.kind),
        ...organization.suborganizations.map((child) => child.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [normalizedQuery, organizations]);

  return (
    <div className="space-y-3">
      {organizations.length > 4 ? (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3.5">
          <Search
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Filtrar organizações principais"
            placeholder="Filtrar por nome ou suborganização..."
            className="h-11 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar filtro"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          {normalizedQuery
            ? `Nenhuma organização corresponde a “${query.trim()}”.`
            : "Ainda não existem organizações principais."}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {filtered.map((root) => {
            const isActive = root.id === activeOrganizationId;
            const modules = root.enabledModules
              .map((module) => MODULE_LABELS[module])
              .join(" · ");
            return (
              <li
                key={root.id}
                className="flex flex-col gap-3 px-3.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                    aria-hidden="true"
                  >
                    <Building2 className="size-4.5" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium wrap-break-word text-foreground">
                        {root.name}
                      </p>
                      <span className="chip shrink-0">
                        {kindLabel(root.kind)}
                      </span>
                      {isActive ? (
                        <span className="chip shrink-0 bg-accent text-accent-foreground">
                          Contexto atual
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {root.members} {root.members === 1 ? "membro" : "membros"}{" "}
                      · {root.suborganizations.length}{" "}
                      {root.suborganizations.length === 1
                        ? "suborganização"
                        : "suborganizações"}
                    </p>
                    {root.suborganizations.length > 0 ? (
                      <p className="text-[11px] leading-relaxed wrap-break-word text-muted-foreground">
                        Suborganizações:{" "}
                        {root.suborganizations
                          .slice(0, 4)
                          .map((child) => child.name)
                          .join(", ")}
                        {root.suborganizations.length > 4
                          ? ` e mais ${root.suborganizations.length - 4}`
                          : ""}
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        Sem suborganizações
                      </p>
                    )}
                    {modules ? (
                      <p className="truncate text-[11px] text-muted-foreground">
                        {modules}
                      </p>
                    ) : null}
                    <div className="pt-1">
                      <MasterVisibilityToggle
                        organizationId={root.id}
                        organizationName={root.name}
                        visible={visibleOrganizationIds.includes(root.id)}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                  <Link
                    href={`/admin/organizacoes?organizacao=${root.id}`}
                    prefetch
                    aria-label={`Abrir configurações de ${root.name}`}
                    className="btn btn-secondary btn-sm"
                  >
                    <Settings2 className="size-3.5" aria-hidden="true" />
                    Configurações
                  </Link>
                  {isActive ? null : (
                    <EnterOrganizationButton
                      organizationId={root.id}
                      organizationName={root.name}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
