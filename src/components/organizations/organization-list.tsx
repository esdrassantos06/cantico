"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { setActiveOrganizationAction } from "@/app/organizacoes/actions";
import { PageHeader } from "@/components/ui/page-header";
import type { UserOrganization } from "@/lib/organizations/context";

const ROLE_LABELS: Record<string, string> = {
  master: "Admin master",
  admin: "Administrador",
  leader: "Líder",
  minister: "Ministro",
  member: "Membro",
};

const KIND_LABELS: Record<string, string> = {
  church: "Igreja",
  band: "Banda",
  other: "Outro",
  suborganization: "Suborganização",
};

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizações"
        description={
          role === "master"
            ? "Como admin master, vê e pode gerir todas as organizações principais."
            : "Escolha a organização que quer consultar. O seu papel pode variar entre organizações."
        }
      />

      <div className="surface divide-y divide-border overflow-hidden">
        {organizations.map((organization) => {
          const isActive = organization.id === activeOrganizationId;
          return (
            <div
              key={organization.id}
              className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                  aria-hidden="true"
                >
                  <Building2 className="size-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {organization.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {KIND_LABELS[organization.kind] ?? organization.kind} ·{" "}
                    {ROLE_LABELS[organization.role] ?? organization.role}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isActive ? (
                  <span className="chip bg-accent text-accent-foreground">
                    Organização atual
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => enterOrganization(organization.id)}
                    disabled={pending}
                    className="btn btn-secondary btn-sm disabled:cursor-not-allowed"
                  >
                    Entrar
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {activeOrganizationId ? (
        <Link href="/" className="btn btn-outline btn-sm">
          Voltar à organização atual
        </Link>
      ) : null}
    </div>
  );
}
