"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronRight,
  CornerDownRight,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { setActiveOrganizationAction } from "@/app/organizacoes/actions";
import { EmptyState } from "@/components/ui/empty-state";
import type { UserOrganization } from "@/lib/organizations/context";
import {
  ORGANIZATION_ROLE_LABELS,
  organizationAccessLabel,
} from "@/lib/organizations/labels";
import {
  MODULE_LABELS,
  type OrganizationModule,
} from "@/lib/organizations/modules";

function roleLabel(role: string): string {
  return ORGANIZATION_ROLE_LABELS[role as keyof typeof ORGANIZATION_ROLE_LABELS] ?? role;
}

export function OrganizationLauncher({
  root,
  suborganizations,
  canManage,
}: {
  root: UserOrganization | null;
  suborganizations: UserOrganization[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function openSuborganization(organizationId: string) {
    if (pending) return;
    startTransition(async () => {
      const result = await setActiveOrganizationAction(organizationId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      router.replace("/");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <p className="meta-label flex items-center gap-1.5">
          <Building2 className="size-3.5" aria-hidden="true" />
          Organização principal
        </p>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
              {root?.name ?? "Organização"}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {suborganizations.length > 0
                ? "Escolha uma suborganização para abrir o contexto dela. Louvor, Diaconia, Kids e outras áreas podem ter módulos e permissões diferentes."
                : "Esta organização ainda não tem suborganizações visíveis para si."}
            </p>
          </div>
          {canManage ? (
            <Link
              href="/admin/organizacoes"
              prefetch
              className="btn btn-outline btn-sm shrink-0"
            >
              <Settings2 className="size-3.5" aria-hidden="true" />
              Gerir suborganizações
            </Link>
          ) : null}
        </div>
      </section>

      {suborganizations.length === 0 ? (
        <EmptyState
          icon={CornerDownRight}
          title="Sem suborganizações"
          description={
            canManage
              ? "Crie ou ative uma suborganização para começar a organizar as áreas da igreja."
              : "Peça a um administrador para o associar a uma suborganização."
          }
          action={
            canManage ? (
              <Link
                href="/admin/organizacoes"
                prefetch
                className="btn btn-primary btn-sm"
              >
                Abrir configurações
              </Link>
            ) : undefined
          }
        />
      ) : (
        <section aria-label="Suborganizações" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="section-title">Suborganizações</h2>
            <span className="chip font-mono tabular-nums">
              {suborganizations.length}
            </span>
          </div>
          <div className="surface divide-y divide-border overflow-hidden">
            {suborganizations.map((organization) => (
              <div
                key={organization.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                    aria-hidden="true"
                  >
                    <CornerDownRight className="size-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {organization.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {roleLabel(organization.role)} ·{" "}
                      {organizationAccessLabel({
                        role: organization.role,
                        inherited: organization.inherited,
                      })}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      {organization.enabledModules
                        .map(
                          (module: OrganizationModule) =>
                            MODULE_LABELS[module] ?? module,
                        )
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openSuborganization(organization.id)}
                  disabled={pending}
                  className="btn btn-secondary btn-sm shrink-0 disabled:cursor-not-allowed"
                >
                  Abrir
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
