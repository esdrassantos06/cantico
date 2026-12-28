"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  ChevronDown,
  CornerDownRight,
  Settings2,
} from "lucide-react";
import { DeleteOrganizationButton } from "@/components/admin/delete-organization-button";
import { OrganizationSettingsForm } from "@/components/admin/organization-settings-form";
import { ORGANIZATION_KIND_LABELS } from "@/lib/organizations/labels";
import {
  MODULE_LABELS,
  type OrganizationModule,
} from "@/lib/organizations/modules";
import { cn } from "@/lib/utils";

type OrganizationSettingView = {
  id: string;
  name: string;
  kind: string;
  parentId: string | null;
  enabledModules: OrganizationModule[];
};

function kindLabel(kind: string): string {
  return (
    ORGANIZATION_KIND_LABELS[kind as keyof typeof ORGANIZATION_KIND_LABELS] ??
    kind
  );
}

function moduleSummary(modules: OrganizationModule[]): string {
  return modules.map((module) => MODULE_LABELS[module]).join(" · ");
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
      className="btn btn-secondary btn-sm shrink-0"
    >
      {open ? "Fechar" : label}
      <ChevronDown
        className={cn(
          "size-3.5 transition-transform duration-200",
          open && "rotate-180",
        )}
        aria-hidden="true"
      />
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
            <article
              key={root.id}
              aria-label={root.name}
              className="surface overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                    aria-hidden="true"
                  >
                    <Building2 className="size-4.5" />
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

              {rootOpen ? (
                <div
                  id={`org-settings-${root.id}`}
                  className="space-y-5 border-t border-border bg-background/40 p-4 sm:p-5"
                >
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-xs font-semibold">
                        <Settings2 className="size-3.5" aria-hidden="true" />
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

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold">
                      Suborganizações de {root.name}
                    </h3>
                    {suborganizations.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border bg-card px-4 py-4 text-sm text-muted-foreground">
                        <p>Ainda não existem suborganizações em {root.name}.</p>
                        <Link
                          href="/admin/membros"
                          prefetch
                          className="mt-2 inline-flex text-xs font-medium text-primary underline underline-offset-4"
                        >
                          Criar em Membros e suborganizações
                        </Link>
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-border bg-card">
                        {suborganizations.map((suborganization) => {
                          const childOpen =
                            rootOpen && openChildId === suborganization.id;
                          return (
                            <div
                              key={suborganization.id}
                              className="border-b border-border last:border-b-0"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                                <div className="flex min-w-0 items-center gap-3">
                                  <CornerDownRight
                                    className="size-4 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">
                                      {suborganization.name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                      Suborganização de {root.name}
                                    </p>
                                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                                      {moduleSummary(
                                        suborganization.enabledModules,
                                      )}
                                    </p>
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
                              {childOpen ? (
                                <div
                                  id={`org-settings-${suborganization.id}`}
                                  className="space-y-4 border-t border-border bg-background/50 px-4 py-4"
                                >
                                  <OrganizationSettingsForm
                                    organization={suborganization}
                                    parentName={root.name}
                                  />
                                  <div className="flex justify-end border-t border-border pt-3">
                                    <DeleteOrganizationButton
                                      organizationId={suborganization.id}
                                      name={suborganization.name}
                                      isSuborganization
                                    />
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </article>
          );
        })
      )}
    </div>
  );
}
