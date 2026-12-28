"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Building2,
  ChevronRight,
  CornerDownRight,
  LoaderCircle,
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
import { navigateWithViewTransition } from "@/lib/motion/view-transition";
import { isWorshipMinistry } from "@/lib/organizations/ministry";
import { MinistryIcon } from "@/components/organizations/ministry-icon";

function roleLabel(role: string): string {
  return (
    ORGANIZATION_ROLE_LABELS[role as keyof typeof ORGANIZATION_ROLE_LABELS] ??
    role
  );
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
  const [openingId, setOpeningId] = useState<string | null>(null);

  function openSuborganization(organizationId: string) {
    if (pending) return;
    setOpeningId(organizationId);
    startTransition(async () => {
      const result = await setActiveOrganizationAction(organizationId);
      if (result.error) {
        setOpeningId(null);
        toast.error(result.error);
        return;
      }
      await navigateWithViewTransition(() => {
        router.replace("/");
        router.refresh();
      });
      setOpeningId(null);
    });
  }

  return (
    <div className="space-y-6">
      <section
        className="space-y-2"
        style={{ viewTransitionName: "home-stage" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0 space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
                {root?.name ?? "Organização"}
              </h1>
              <span className="chip bg-secondary">
                <Building2 className="size-3.5" aria-hidden="true" />
                Organização principal
              </span>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              {suborganizations.length > 0
                ? "Escolha o ministério onde vai trabalhar. Cada contexto tem os seus próprios membros, permissões e ferramentas."
                : "Esta organização funciona como contexto único. Pode usar diretamente os módulos ativos nos atalhos abaixo ou criar suborganizações para separar áreas."}
            </p>
            {suborganizations.length > 0 ? (
              <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
                Ensaios e sugestões de louvores ficam disponíveis nas
                suborganizações definidas como Louvor.
              </p>
            ) : null}
          </motion.div>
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
          title="Ainda sem suborganizações"
          description={
            canManage
              ? "Não é obrigatório criar. Repertório, Eventos, Agenda e os restantes módulos ativos já funcionam nesta organização. Ensaios e Sugestões de louvores ficam disponíveis quando criares uma suborganização do tipo Louvor."
              : "Esta organização funciona como contexto único. Se for necessário separar áreas, peça a um administrador para criar suborganizações."
          }
          action={
            canManage ? (
              <Link
                href="/admin/membros"
                prefetch
                className="btn btn-primary btn-sm"
              >
                Criar suborganização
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
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.06,
              duration: 0.42,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="surface divide-y divide-border overflow-hidden"
          >
            {suborganizations.map((organization, index) => {
              const opening = openingId === organization.id;
              const worship = isWorshipMinistry({
                ministryType: organization.ministryType,
                isSuborganization: organization.parentId !== null,
              });
              const moduleSummary = organization.enabledModules
                .filter(
                  (module) =>
                    module !== "home" && !(worship && module === "rehearsals"),
                )
                .map(
                  (module: OrganizationModule) =>
                    MODULE_LABELS[module] ?? module,
                )
                .join(" · ");
              return (
                <motion.div
                  key={organization.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.08 + index * 0.035,
                    duration: 0.32,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                  aria-busy={opening || undefined}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={
                        worship
                          ? "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
                          : "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                      }
                      aria-hidden="true"
                    >
                      <MinistryIcon icon={organization.ministryIcon} />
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
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                        {worship
                          ? "Inclui ensaios e sugestões de louvores"
                          : moduleSummary || "Contexto do ministério"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSuborganization(organization.id)}
                    disabled={pending}
                    aria-label={`Abrir contexto ${organization.name}`}
                    className="btn btn-secondary btn-sm shrink-0 disabled:cursor-not-allowed"
                  >
                    {opening ? (
                      <>
                        A abrir
                        <LoaderCircle
                          className="size-3.5 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <>
                        Abrir contexto
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        </section>
      )}
    </div>
  );
}
