"use client";

import { useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ChevronRight, CornerDownRight, Home } from "lucide-react";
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
  return ORGANIZATION_ROLE_LABELS[role as keyof typeof ORGANIZATION_ROLE_LABELS] ?? role;
}

function kindLabel(kind: string): string {
  return ORGANIZATION_KIND_LABELS[kind as keyof typeof ORGANIZATION_KIND_LABELS] ?? kind;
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

  const groups = useMemo(() => {
    const roots = organizations.filter((item) => item.parentId === null);
    const children = organizations.filter((item) => item.parentId !== null);
    return roots.map((root) => ({
      root,
      children: children
        .filter((child) => child.parentId === root.id)
        .sort((left, right) => left.name.localeCompare(right.name)),
    }));
  }, [organizations]);

  const activeOrganization = organizations.find(
    (item) => item.id === activeOrganizationId,
  );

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
            ? "Como admin master, vê todas as igrejas, bandas e suborganizações. O papel e os módulos podem variar em cada contexto."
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
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip">
              {roleLabel(activeOrganization.role)}
            </span>
            <span className="chip">
              {activeOrganization.inherited || activeOrganization.role === "master"
                ? organizationAccessLabel({
                    role: activeOrganization.role,
                    inherited: activeOrganization.inherited,
                  })
                : kindLabel(activeOrganization.kind)}
            </span>
            <Link href="/" className="btn btn-secondary btn-sm">
              Continuar aqui
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      {groups.length === 0 ? (
        <div className="surface px-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Não pertence a nenhuma organização principal.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(({ root, children }) => (
            <section
              key={root.id}
              aria-label={root.name}
              className={cn(
                "surface overflow-hidden",
                root.id === activeOrganizationId && "ring-1 ring-primary/25",
              )}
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
                    <p className="truncate text-sm font-semibold">
                      {root.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {kindLabel(root.kind)} · {roleLabel(root.role)}
                      {root.role === "master"
                        ? " · Acesso global"
                        : " · Organização principal"}
                    </p>
                  </div>
                </div>
                {openButton(root)}
              </div>

              {children.length > 0 ? (
                <div className="border-t border-border bg-background/40">
                  <p className="px-4 pt-3 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase sm:px-5">
                    Suborganizações
                  </p>
                  <div className="divide-y divide-border">
                    {children.map((child) => (
                      <div
                        key={child.id}
                        className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
                      >
                        <div className="flex min-w-0 items-center gap-3 pl-1">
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
