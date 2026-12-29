"use client";

import { useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { updateOrganizationAction } from "@/app/admin/organizacoes/actions";
import { Checkbox } from "@/components/ui/form-controls";
import { fieldClassName } from "@/components/ui/form-field";
import { FormSelect } from "@/components/ui/form-select";
import { MinistryIconPicker } from "@/components/admin/ministry-icon-picker";
import {
  MINISTRY_TYPE_LABELS,
  SUBORGANIZATION_MINISTRY_TYPES,
  parseSuborganizationMinistryType,
} from "@/lib/organizations/ministry";
import {
  MODULE_LABELS,
  ORGANIZATION_MODULES,
  type OrganizationModule,
} from "@/lib/organizations/modules";

interface OrganizationSettingsFormProps {
  organization: {
    id: string;
    name: string;
    kind: string;
    ministryType?: string;
    ministryIcon?: string;
    parentId: string | null;
    enabledModules: string[];
  };
  parentName?: string;
}

export function OrganizationSettingsForm({
  organization,
  parentName,
}: OrganizationSettingsFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isSuborganization = organization.parentId !== null;
  const currentMinistryType = parseSuborganizationMinistryType(
    organization.ministryType,
  );

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await updateOrganizationAction(new FormData(form));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Organização atualizada.");
      router.refresh();
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <input type="hidden" name="organizationId" value={organization.id} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_170px]">
        <label className="space-y-1.5 text-xs font-medium">
          <span>Nome</span>
          <input
            name="name"
            defaultValue={organization.name}
            required
            maxLength={80}
            disabled={pending}
            className={fieldClassName}
          />
        </label>
        {isSuborganization ? (
          <label className="space-y-1.5 text-xs font-medium">
            <span>Tipo de ministério</span>
            <FormSelect
              name="ministryType"
              ariaLabel="Tipo de ministério"
              defaultValue={currentMinistryType}
              disabled={pending}
              options={SUBORGANIZATION_MINISTRY_TYPES.map((type) => ({
                value: type,
                label: MINISTRY_TYPE_LABELS[type],
              }))}
            />
          </label>
        ) : (
          <label className="space-y-1.5 text-xs font-medium">
            <span>Tipo</span>
            <FormSelect
              name="kind"
              ariaLabel="Tipo de organização"
              defaultValue={organization.kind}
              disabled={pending}
              options={[
                { value: "church", label: "Igreja" },
                { value: "band", label: "Banda" },
                { value: "other", label: "Outro projeto" },
              ]}
            />
          </label>
        )}
      </div>

      {isSuborganization ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium">Ícone do ministério</legend>
          <MinistryIconPicker
            defaultValue={organization.ministryIcon}
            disabled={pending}
          />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            O tipo Louvor ativa Ensaios e Sugestões de louvores. O ícone aparece
            na lista de suborganizações da página inicial e nas configurações.
          </p>
        </fieldset>
      ) : null}

      {isSuborganization && parentName ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Pertence à organização principal{" "}
          <span className="font-medium text-foreground">{parentName}</span>.
        </p>
      ) : null}

      {isSuborganization ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium">Módulos ativos</legend>
          <div className="flex flex-wrap gap-2">
            {ORGANIZATION_MODULES.map((module: OrganizationModule) => {
              const isHome = module === "home";
              return (
                <label
                  key={module}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-3.5 text-xs font-medium `has-checked:text-accent-foreground has-checked:bg-accent has-checked:text-accent-foreground"
                >
                  <Checkbox
                    name="modules"
                    value={module}
                    defaultChecked={
                      isHome || organization.enabledModules.includes(module)
                    }
                    disabled={pending || isHome}
                  />
                  {MODULE_LABELS[module]}
                </label>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Início está sempre ativo. Desative Repertório em suborganizações
            como Diaconia ou Kids que não usam músicas.
          </p>
        </fieldset>
      ) : (
        <p className="rounded-lg bg-secondary/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          A organização principal funciona como hub das suborganizações e usa
          apenas Início na navegação. Os módulos específicos configuram-se em
          cada suborganização.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary btn-sm disabled:cursor-not-allowed"
      >
        <Save className="size-3.5" aria-hidden="true" />
        {pending ? "A guardar..." : "Guardar configurações"}
      </button>
    </form>
  );
}
