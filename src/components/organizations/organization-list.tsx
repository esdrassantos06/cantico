"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  Home,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { setActiveOrganizationAction } from "@/app/organizacoes/actions";
import { PageHeader } from "@/components/ui/page-header";
import type { UserOrganization } from "@/lib/organizations/context";
import {
  ORGANIZATION_KIND_LABELS,
  ORGANIZATION_ROLE_LABELS,
  organizationAccessLabel,
} from "@/lib/organizations/labels";
import { cn } from "@/lib/utils";

function roleLabel(role: string): string {
  return (
    ORGANIZATION_ROLE_LABELS[
      role as keyof typeof ORGANIZATION_ROLE_LABELS
    ] ?? role
  );
}

function kindLabel(kind: string): string {
  return (
    ORGANIZATION_KIND_LABELS[kind as keyof typeof ORGANIZATION_KIND_LABELS] ??
    kind
  );
}

export function OrganizationList({
  organizations,
  activeOrganizationId,
  role,
}: {
  organizations: UserOrganization[];
  activeOrganizationId: string;
  role: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const roots = organizations.filter((item) => item.parentId === null);
    const children = organizations.filter((item) => item.parentId !== null);
    return roots
      .map((root) => ({
        root,
        children: children
          .filter((child) => child.parentId === root.id)
          .sort((left, right) => left.name.localeCompare(right.name)),
      }))
      .sort((left, right) => {
        const leftActive =
          left.root.id === activeOrganizationId ||
          left.children.some((child) => child.id === activeOrganizationId);
        const rightActive =
          right.root.id === activeOrganizationId ||
          right.children.some((child) => child.id === activeOrganizationId);
        if (leftActive !== rightActive) return leftActive ? -1 : 1;
        return left.root.name.localeCompare(right.root.name);
      });
  }, [activeOrganizationId, organizations]);

  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    if (groups.length <= 3) return new Set();
    return new Set(
      groups
        .filter(
          (group) =>
            group.children.length > 0 &&
            group.root.id !== activeOrganizationId &&
            !group.children.some(
              (child) => child.id === activeOrganizationId,
            ),
        )
        .map((group) => group.root.id),
    );
  });

  const activeOrganization = organizations.find(
    (item) => item.id === activeOrganizationId,
  );

  const normalizedQuery = query.trim().toLowerCase();
  const filteredGroups = groups
    .map((group) => {
      if (!normalizedQuery) return group;
      const rootMatches = [
        group.root.name,
        kindLabel(group.root.kind),
        roleLabel(group.root.role),
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
      if (rootMatches) return group;
      const matchingChildren = group.children.filter((child) =>
        [child.name, roleLabel(child.role)]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
      );
      return { root: group.root, children: matchingChildren };
    })
    .filter(
      (group) =>
        !normalizedQuery ||
        group.children.length > 0 ||
        [group.root.name, kindLabel(group.root.kind), roleLabel(group.root.role)]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
    );

  const totalSuborganizations = organizations.filter(
    (item) => item.parentId !== null,
  ).length;

  function toggleGroup(organizationId: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(organizationId)) next.delete(organizationId);
      else next.add(organizationId);
      return next;
    });
  }

  function enterOrganization(organizationId: string) {
    if (pending || organizationId === activeOrganizationId) return;
    startTransition(async () => {
      const result = await setActiveOrganizationAction(organizationId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      router.push("/");
      router.refresh();
    });
  }

  function openButton(organization: UserOrganization) {
    if (organization.id === activeOrganizationId) {
      return (
        <span className="chip shrink-0 bg-accent text-accent-foreground">
          Contexto atual
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={() => enterOrganization(organization.id)}
        disabled={pending}
        className="btn btn-secondary btn-sm shrink-0 disabled:cursor-not-allowed"
      >
        Abrir
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="As suas organizações"
        description={
          role === "master"
            ? "Como admin master, vê todas as igrejas, bandas e suborganizações. Escolha o contexto que quer abrir ou gerir."
            : "Igrejas e bandas são organizações principais. Louvor, Diaconia, Kids e outras áreas são suborganizações. O seu papel pode variar entre contextos."
        }
      />

      {activeOrganization ? (
        <section
          aria-label="Contexto atual"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-accent/50 px-4 py-3"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
              aria-hidden="true"
            >
              <Home className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Contexto atual</p>
              <p className="truncate text-sm font-semibold">
                {activeOrganization.name}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {roleLabel(activeOrganization.role)} ·{" "}
                {activeOrganization.inherited ||
                activeOrganization.role === "master"
                  ? organizationAccessLabel({
                      role: activeOrganization.role,
                      inherited: activeOrganization.inherited,
                    })
                  : kindLabel(activeOrganization.kind)}
              </p>
            </div>
          </div>
          <Link href="/" className="btn btn-primary btn-sm shrink-0">
            Continuar aqui
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      {groups.length === 0 ? (
        <div className="surface px-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Não pertence a nenhuma organização principal.
          </p>
        </div>
      ) : (
        <>
          {organizations.length > 2 ? (
            <div className="surface flex items-center gap-2 px-3.5">
              <Search
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Filtrar organizações e suborganizações"
                placeholder="Filtrar por nome, tipo ou papel..."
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

          <section aria-label="Organizações principais" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="section-title">Organizações principais</h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="chip">
                  {groups.length}{" "}
                  {groups.length === 1
                    ? "organização principal"
                    : "organizações principais"}
                </span>
                <span className="chip">
                  {totalSuborganizations}{" "}
                  {totalSuborganizations === 1
                    ? "suborganização"
                    : "suborganizações"}
                </span>
              </div>
            </div>

            {filteredGroups.length === 0 ? (
              <div className="surface px-4 py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Nenhuma organização corresponde a “{query.trim()}”.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredGroups.map(({ root, children }) => {
                  const groupContainsActive =
                    root.id === activeOrganizationId ||
                    children.some(
                      (child) => child.id === activeOrganizationId,
                    );
                  const isCollapsed =
                    !normalizedQuery && collapsed.has(root.id);
                  const panelId = `suborganizations-${root.id}`;
                  return (
                    <article
                      key={root.id}
                      aria-label={root.name}
                      className={cn(
                        "surface overflow-hidden",
                        groupContainsActive && "ring-1 ring-primary/25",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          {root.parentId === null && children.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => toggleGroup(root.id)}
                              aria-expanded={!isCollapsed}
                              aria-controls={panelId}
                              aria-label={`${
                                isCollapsed ? "Mostrar" : "Ocultar"
                              } suborganizações de ${root.name}`}
                              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <ChevronDown
                                className={cn(
                                  "size-4 transition-transform duration-200",
                                  isCollapsed && "-rotate-90",
                                )}
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}
                          <span
                            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                            aria-hidden="true"
                          >
                            <Building2 className="size-4.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {root.name}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {kindLabel(root.kind)} · {roleLabel(root.role)}
                              {root.role === "master"
                                ? " · Acesso global"
                                : " · Organização principal"}
                            </p>
                            {children.length > 0 ? (
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                {children.length}{" "}
                                {children.length === 1
                                  ? "suborganização"
                                  : "suborganizações"}
                                {isCollapsed
                                  ? ` · ${children
                                      .slice(0, 3)
                                      .map((child) => child.name)
                                      .join(", ")}${
                                      children.length > 3 ? "…" : ""
                                    }`
                                  : ""}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        {openButton(root)}
                      </div>

                      {children.length > 0 && !isCollapsed ? (
                        <div
                          id={panelId}
                          className="border-t border-border bg-background/40"
                        >
                          <div className="divide-y divide-border">
                            {children.map((child) => (
                              <div
                                key={child.id}
                                className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
                              >
                                <div className="flex min-w-0 items-center gap-3 pl-1 sm:pl-7">
                                  <CornerDownRight
                                    className="size-4 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">
                                      {child.name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                      {roleLabel(child.role)} ·{" "}
                                      {organizationAccessLabel({
                                        role: child.role,
                                        inherited: child.inherited,
                                      })}
                                    </p>
                                  </div>
                                </div>
                                {openButton(child)}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
