"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Building2, ChevronDown, Settings2 } from "lucide-react";
import { DeleteOrganizationButton } from "@/components/admin/delete-organization-button";
import { OrganizationSettingsForm } from "@/components/admin/organization-settings-form";
import { MinistryIcon } from "@/components/organizations/ministry-icon";
import { ORGANIZATION_KIND_LABELS } from "@/lib/organizations/labels";
import {
  MINISTRY_TYPE_LABELS,
  type MinistryType,
} from "@/lib/organizations/ministry";
import type { MinistryIconKey } from "@/lib/organizations/ministry-icons";
import {
  MODULE_LABELS,
  type OrganizationModule,
} from "@/lib/organizations/modules";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

type OrganizationSettingView = {
  id: string;
  name: string;
  kind: string;
  ministryType: MinistryType;
  ministryIcon: MinistryIconKey;
  parentId: string | null;
  enabledModules: OrganizationModule[];
};

function kindLabel(kind: string): string {
  return (
    ORGANIZATION_KIND_LABELS[kind as keyof typeof ORGANIZATION_KIND_LABELS] ??
    kind
  );
}

function OpenButton({
  open,
  label,
  onClick,
  controls,
}: {
  open: boolean;
  label: string;
  onClick: () => void;
  controls: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      className={cn(
        "btn btn-sm shrink-0 active:scale-[0.98]",
        open ? "btn-outline" : "btn-secondary",
      )}
    >
      {open ? "Fechar" : label}
      <motion.span
        animate={{ rotate: open ? 180 : 0 }}
        transition={SPRING_SNAPPY}
        className="inline-flex"
        aria-hidden="true"
      >
        <ChevronDown className="size-3.5" />
      </motion.span>
    </button>
  );
}

export function OrganizationsSettingsClient({
  organizations,
  adminRole,
  initialOpenRootId,
}: {
  organizations: OrganizationSettingView[];
  adminRole: string;
  initialOpenRootId?: string;
}) {
  const reducedMotion = useReducedMotion();
  const [openRootId, setOpenRootId] = useState<string | null>(() =>
    initialOpenRootId &&
    organizations.some(
      (organization) =>
        organization.id === initialOpenRootId && organization.parentId === null,
    )
      ? initialOpenRootId
      : null,
  );
  const [openChildId, setOpenChildId] = useState<string | null>(null);
  const roots = organizations.filter(
    (organization) => organization.parentId === null,
  );
  const children = organizations.filter(
    (organization) => organization.parentId !== null,
  );

  function toggleRoot(id: string) {
    setOpenRootId((current) => {
      const next = current === id ? null : id;
      if (!next) setOpenChildId(null);
      return next;
    });
  }

  function toggleChild(id: string) {
    setOpenChildId((current) => (current === id ? null : id));
  }

  return (
    <div className="space-y-4">
      {roots.length === 0 ? (
        <div className="surface px-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhuma organização principal disponível.
          </p>
        </div>
      ) : (
        roots.map((root) => {
          const suborganizations = children.filter(
            (child) => child.parentId === root.id,
          );
          const rootOpen = openRootId === root.id;
          return (
            <motion.article
              key={root.id}
              layout
              aria-label={root.name}
              whileHover={reducedMotion ? undefined : { y: -2 }}
              transition={SPRING_SNAPPY}
              className={cn(
                "surface overflow-hidden transition-[box-shadow,border-color] duration-300",
                rootOpen
                  ? "border-primary/30 shadow-[0_16px_40px_-28px_rgb(var(--shadow-color)/0.45)]"
                  : "hover:border-ring/30",
              )}
            >
              <div
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 px-4 py-4 transition-colors duration-300 sm:px-5",
                  rootOpen && "bg-accent/20",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15"
                    aria-hidden="true"
                  >
                    <Building2 className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold">
                      {root.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {kindLabel(root.kind)} · {suborganizations.length}{" "}
                      {suborganizations.length === 1
                        ? "suborganização"
                        : "suborganizações"}
                    </p>
                  </div>
                </div>
                <OpenButton
                  open={rootOpen}
                  label="Abrir configurações"
                  onClick={() => toggleRoot(root.id)}
                  controls={`org-settings-${root.id}`}
                />
              </div>

              <AnimatePresence initial={false}>
                {rootOpen ? (
                  <motion.div
                    key="root-panel"
                    id={`org-settings-${root.id}`}
                    initial={reducedMotion ? false : { height: 0, opacity: 0 }}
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
                    <div className="space-y-5 border-t border-border bg-background/40 p-4 sm:p-5">
                      <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_10px_30px_-24px_rgb(var(--shadow-color)/0.35)]">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                          <h3 className="flex items-center gap-2 text-xs font-semibold">
                            <Settings2
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            Configurações de {root.name}
                          </h3>
                          {adminRole === "master" && roots.length > 1 ? (
                            <DeleteOrganizationButton
                              organizationId={root.id}
                              name={root.name}
                              isSuborganization={false}
                            />
                          ) : null}
                        </div>
                        <OrganizationSettingsForm organization={root} />
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-semibold">
                            Suborganizações de {root.name}
                          </h3>
                          <span className="chip font-mono text-[10px] tabular-nums">
                            {suborganizations.length}
                          </span>
                        </div>
                        {suborganizations.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-5 text-sm text-muted-foreground">
                            <p>
                              Ainda não existem suborganizações em {root.name}.
                            </p>
                            <Link
                              href="/admin/membros"
                              prefetch
                              className="mt-2 inline-flex text-xs font-medium text-primary underline underline-offset-4"
                            >
                              Criar em Membros e suborganizações
                            </Link>
                          </div>
                        ) : (
                          <div className="overflow-hidden rounded-2xl border border-border bg-card">
                            {suborganizations.map((suborganization) => {
                              const childOpen =
                                rootOpen && openChildId === suborganization.id;
                              return (
                                <div
                                  key={suborganization.id}
                                  className="border-b border-border last:border-b-0"
                                >
                                  <div
                                    className={cn(
                                      "flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-200 sm:px-5",
                                      childOpen
                                        ? "bg-accent/25"
                                        : "hover:bg-secondary/50",
                                    )}
                                  >
                                    <div className="flex min-w-0 items-center gap-3">
                                      <span
                                        className={cn(
                                          "inline-flex size-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
                                          childOpen
                                            ? "border-primary/30 bg-primary text-primary-foreground"
                                            : "border-border bg-background text-primary",
                                        )}
                                        aria-hidden="true"
                                      >
                                        <MinistryIcon
                                          icon={suborganization.ministryIcon}
                                          className="size-4"
                                        />
                                      </span>
                                      <div className="min-w-0">
                                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                          <p className="truncate text-sm font-medium">
                                            {suborganization.name}
                                          </p>
                                          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
                                            {
                                              MINISTRY_TYPE_LABELS[
                                                suborganization.ministryType
                                              ]
                                            }
                                          </span>
                                        </div>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                          Suborganização de {root.name}
                                        </p>
                                        <div className="mt-1.5 flex flex-wrap gap-1">
                                          {suborganization.enabledModules.map(
                                            (module) => (
                                              <span
                                                key={module}
                                                className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                                              >
                                                {MODULE_LABELS[module]}
                                              </span>
                                            ),
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <OpenButton
                                      open={childOpen}
                                      label="Abrir configurações"
                                      onClick={() =>
                                        toggleChild(suborganization.id)
                                      }
                                      controls={`org-settings-${suborganization.id}`}
                                    />
                                  </div>
                                  <AnimatePresence initial={false}>
                                    {childOpen ? (
                                      <motion.div
                                        key="child-panel"
                                        id={`org-settings-${suborganization.id}`}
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
                                        <div className="space-y-4 border-t border-border bg-background/50 px-4 py-4 sm:px-5">
                                          <OrganizationSettingsForm
                                            organization={suborganization}
                                            parentName={root.name}
                                          />
                                          <div className="flex justify-end border-t border-border pt-3">
                                            <DeleteOrganizationButton
                                              organizationId={
                                                suborganization.id
                                              }
                                              name={suborganization.name}
                                              isSuborganization
                                            />
                                          </div>
                                        </div>
                                      </motion.div>
                                    ) : null}
                                  </AnimatePresence>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.article>
          );
        })
      )}
    </div>
  );
}
