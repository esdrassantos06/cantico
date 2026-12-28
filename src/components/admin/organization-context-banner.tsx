import { Building2 } from "lucide-react";

export function OrganizationContextBanner({
  organizationName,
  contextName,
  isSuborganization,
}: {
  organizationName: string;
  contextName: string;
  isSuborganization: boolean;
}) {
  return (
    <section
      aria-label="Organização em gestão"
      className="flex items-center gap-3 rounded-xl border border-primary/20 bg-accent/40 px-4 py-3"
    >
      <span
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
        aria-hidden="true"
      >
        <Building2 className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
          Organização em gestão
        </p>
        <p className="truncate text-sm font-semibold">{organizationName}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {isSuborganization
            ? `Contexto ativo: ${contextName} · a mostrar dados de ${organizationName}`
            : "Organização principal"}
        </p>
      </div>
    </section>
  );
}
