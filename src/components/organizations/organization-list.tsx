"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Home,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { setActiveOrganizationAction } from "@/app/organizacoes/actions";
import { MinistryIcon } from "@/components/organizations/ministry-icon";
import { PageHeader } from "@/components/ui/page-header";
import type { UserOrganization } from "@/lib/organizations/context";
import {
  ORGANIZATION_KIND_LABELS,
  ORGANIZATION_ROLE_LABELS,
  organizationAccessLabel,
} from "@/lib/organizations/labels";
import { MINISTRY_TYPE_LABELS } from "@/lib/organizations/ministry";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

function roleLabel(role: string): string {
  return (
    ORGANIZATION_ROLE_LABELS[role as keyof typeof ORGANIZATION_ROLE_LABELS] ??
    role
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
  const reducedMotion = useReducedMotion();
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
            !group.children.some((child) => child.id === activeOrganizationId),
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
        [
          child.name,
          roleLabel(child.role),
          MINISTRY_TYPE_LABELS[child.ministryType],
        ]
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
        [
          group.root.name,
          kindLabel(group.root.kind),
          roleLabel(group.root.role),
        ]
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
        <span className="chip shrink-0 gap-1.5 bg-accent text-accent-foreground">
          <span
            className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse"
            aria-hidden="true"
          />
          Contexto atual
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={() => enterOrganization(organization.id)}
        disabled={pending}
        className="btn btn-secondary btn-sm shrink-0 active:scale-[0.98] disabled:cursor-not-allowed"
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
            ? "Escolha o contexto que quer abrir. Como admin master, tem acesso a todas as organizações e suborganizações."
            : "Cada igreja ou banda é uma organização principal; Louvor, Diaconia ou Kids são suborganizações. O seu papel pode variar entre contextos."
        }
      />

      {activeOrganization ? (
        <motion.section
          layout
          aria-label="Contexto atual"
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SNAPPY}
          className="relative overflow-hidden rounded-2xl border border-primary/20 bg-accent/45 px-4 py-3.5"
        >
          <div
            className="pointer-events-none absolute -top-12 -right-8 size-32 rounded-full bg-primary/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
                aria-hidden="true"
              >
                <Home className="size-4.5" />
                <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-background bg-success" />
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
          </div>
        </motion.section>
      ) : null}

      {groups.length === 0 ? (
        <div className="surface px-4 py-8 text-center">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Ainda não pertence a nenhuma organização. Peça a um administrador
            para o associar a uma organização ou suborganização.
          </p>
        </div>
      ) : (
        <>
          {organizations.length > 2 ? (
            <div className="surface flex items-center gap-2 rounded-full px-3.5">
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
              <AnimatePresence initial={false}>
                {query ? (
                  <motion.button
                    key="clear"
                    type="button"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    onClick={() => setQuery("")}
                    aria-label="Limpar filtro"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </motion.button>
                ) : null}
              </AnimatePresence>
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
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="surface px-4 py-8 text-center"
              >
                <p className="text-sm text-muted-foreground">
                  Nenhuma organização corresponde a “{query.trim()}”.
                </p>
              </motion.div>
            ) : (
              <motion.div layout className="space-y-3">
                <AnimatePresence initial={false} mode="popLayout">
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
                      <motion.article
                        key={root.id}
                        layout
                        aria-label={root.name}
                        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          reducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.98 }
                        }
                        whileHover={reducedMotion ? undefined : { y: -2 }}
                        transition={SPRING_SNAPPY}
                        className={cn(
                          "surface overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-ring/30 hover:shadow-[0_16px_40px_-30px_rgb(var(--shadow-color)/0.45)]",
                          groupContainsActive &&
                            "border-primary/30 ring-1 ring-primary/20",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            {root.parentId === null && children.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => toggleGroup(root.id)}
                                aria-expanded={!isCollapsed}
                                aria-controls={panelId}
                                aria-label={`${
                                  isCollapsed ? "Mostrar" : "Ocultar"
                                } suborganizações de ${root.name}`}
                                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-ring/40 hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <motion.span
                                  animate={{ rotate: isCollapsed ? -90 : 0 }}
                                  transition={SPRING_SNAPPY}
                                  className="inline-flex"
                                  aria-hidden="true"
                                >
                                  <ChevronDown className="size-4" />
                                </motion.span>
                              </button>
                            ) : null}
                            <span
                              className={cn(
                                "inline-flex size-11 shrink-0 items-center justify-center rounded-2xl ring-1",
                                groupContainsActive
                                  ? "bg-primary text-primary-foreground ring-primary/20"
                                  : "bg-primary/10 text-primary ring-primary/15",
                              )}
                              aria-hidden="true"
                            >
                              <Building2 className="size-5" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="truncate text-sm font-semibold">
                                  {root.name}
                                </p>
                                {root.role === "master" ? (
                                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    Acesso global
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {kindLabel(root.kind)} · {roleLabel(root.role)}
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

                        <AnimatePresence initial={false}>
                          {children.length > 0 && !isCollapsed ? (
                            <motion.div
                              key="children"
                              id={panelId}
                              initial={
                                reducedMotion
                                  ? false
                                  : { height: 0, opacity: 0 }
                              }
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={
                                reducedMotion
                                  ? { duration: 0 }
                                  : {
                                      ...SPRING_SNAPPY,
                                      opacity: { duration: 0.2 },
                                    }
                              }
                              className="overflow-hidden"
                            >
                              <div className="border-t border-border bg-background/40">
                                <div className="divide-y divide-border">
                                  {children.map((child) => {
                                    const childActive =
                                      child.id === activeOrganizationId;
                                    return (
                                      <motion.div
                                        layout
                                        key={child.id}
                                        className={cn(
                                          "flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-200 sm:px-5",
                                          childActive
                                            ? "bg-accent/35"
                                            : "hover:bg-accent/20",
                                        )}
                                      >
                                        <div className="flex min-w-0 items-center gap-3 pl-1 sm:pl-10">
                                          <span
                                            className={cn(
                                              "inline-flex size-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
                                              childActive
                                                ? "border-primary/30 bg-primary text-primary-foreground"
                                                : "border-border bg-card text-primary",
                                            )}
                                            aria-hidden="true"
                                          >
                                            <MinistryIcon
                                              icon={child.ministryIcon}
                                              className="size-4"
                                            />
                                          </span>
                                          <div className="min-w-0">
                                            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                              <p className="truncate text-sm font-medium">
                                                {child.name}
                                              </p>
                                              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                {
                                                  MINISTRY_TYPE_LABELS[
                                                    child.ministryType
                                                  ]
                                                }
                                              </span>
                                            </div>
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
                                      </motion.div>
                                    );
                                  })}
                                </div>
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
