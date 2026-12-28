"use client";

import { useRef, useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, ImageIcon, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { FileField } from "@/components/ui/form-controls";
import {
  clearOrganizationIdentityAction,
  updateOrganizationLogoInvertAction,
  uploadOrganizationIdentityAction,
} from "@/app/admin/configuracoes/identity-actions";
import {
  LOGO_INVERT_OPTIONS,
  shouldInvertLogo,
  type LogoInvertTheme,
} from "@/lib/brand/logo-invert";
import { cn } from "@/lib/utils";

function AssetForm({
  kind,
  label,
  description,
  currentUrl,
}: {
  kind: "logo" | "favicon";
  label: string;
  description: string;
  currentUrl: string | null;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("kind", kind);
    startTransition(async () => {
      const result = await uploadOrganizationIdentityAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`${label} atualizada.`);
      formRef.current?.reset();
      router.refresh();
    });
  }

  function clear() {
    if (pending) return;
    startTransition(async () => {
      const result = await clearOrganizationIdentityAction(kind);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`${label} removida.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-background p-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {currentUrl ? (
        <div className="flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentUrl}
            alt=""
            className={
              kind === "logo"
                ? "h-10 w-auto max-w-40 rounded-lg border border-border bg-card object-contain p-1.5"
                : "size-10 rounded-lg border border-border bg-card object-contain p-1.5"
            }
          />
          <button
            type="button"
            onClick={clear}
            disabled={pending}
            className="btn btn-outline btn-sm text-destructive"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Remover
          </button>
        </div>
      ) : null}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <FileField
          name="file"
          required
          disabled={pending}
          accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
          aria-label={`Ficheiro de ${label.toLowerCase()}`}
          className="flex-1"
        />
        <button
          type="submit"
          disabled={pending}
          className="btn btn-secondary btn-sm shrink-0"
        >
          <Upload className="size-3.5" aria-hidden="true" />
          {pending ? "A enviar..." : "Enviar"}
        </button>
      </form>
    </div>
  );
}

function LogoInvertForm({
  logoUrl,
  initialTheme,
}: {
  logoUrl: string | null;
  initialTheme: LogoInvertTheme;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<LogoInvertTheme>(initialTheme);
  const [pending, startTransition] = useTransition();

  function selectTheme(nextTheme: LogoInvertTheme) {
    if (pending || nextTheme === theme) return;
    const previous = theme;
    setTheme(nextTheme);
    startTransition(async () => {
      const result = await updateOrganizationLogoInvertAction({
        theme: nextTheme,
      });
      if (result.error) {
        setTheme(previous);
        toast.error(result.error);
        return;
      }
      toast.success("Inversão da logo atualizada.", { duration: 1500 });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-background p-4">
      <div>
        <p className="text-sm font-medium">Inverter cores da logo</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          Inverte as cores da imagem no tema indicado. Útil quando a logo tem
          tinta escura e desaparece no fundo escuro, ou o contrário. Não altera
          o favicon nem os emails.
        </p>
      </div>

      {logoUrl ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {(["light", "dark"] as const).map((mode) => (
            <div
              key={mode}
              className={cn(
                "flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-border p-3",
                mode === "light" ? "bg-[#fcfcfa]" : "bg-[#111214]",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt=""
                className="h-10 w-auto max-w-full object-contain"
                style={{
                  filter: shouldInvertLogo(theme, mode)
                    ? "invert(1)"
                    : undefined,
                }}
              />
              <span
                className={cn(
                  "text-[10px] font-medium tracking-wide uppercase",
                  mode === "light" ? "text-[#5c5c66]" : "text-[#a1a1aa]",
                )}
              >
                {mode === "light" ? "Tema claro" : "Tema escuro"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border px-4 py-3 text-center text-xs text-muted-foreground">
          Envie uma logo para ver a pré-visualização nos dois temas.
        </p>
      )}

      <div
        role="radiogroup"
        aria-label="Inverter cores da logo"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {LOGO_INVERT_OPTIONS.map((option) => {
          const active = option.value === theme;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={pending}
              onClick={() => selectTheme(option.value)}
              className={cn(
                "relative flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 text-left text-xs font-medium transition-colors disabled:cursor-wait",
                active
                  ? "border-foreground bg-secondary text-foreground"
                  : "border-border bg-card text-foreground hover:border-input hover:bg-secondary/60",
              )}
            >
              {option.label}
              {active ? (
                <Check
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function OrganizationIdentityForm({
  organizationName,
  logoUrl,
  faviconUrl,
  logoInvertTheme,
}: {
  organizationName: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  logoInvertTheme: LogoInvertTheme;
}) {
  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-xl bg-secondary/50 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        <ImageIcon
          className="mt-0.5 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        O nome da organização (
        <span className="font-medium text-foreground">{organizationName}</span>)
        substitui o Cântico na aplicação, páginas públicas e emails. As imagens
        são guardadas em object storage S3-compatible (Garage) e servidas pela
        aplicação como logo e favicon.
      </p>
      <AssetForm
        kind="logo"
        label="Logo da organização"
        description="PNG, JPG, WEBP ou SVG até 1 MB, entre 32 x 32 e 4096 x 2048 px e com proporção até 20:1. Aparece na navegação, páginas públicas e emails."
        currentUrl={logoUrl}
      />
      <LogoInvertForm logoUrl={logoUrl} initialTheme={logoInvertTheme} />
      <AssetForm
        kind="favicon"
        label="Favicon"
        description="PNG, JPG, WEBP, SVG ou ICO até 1 MB, quadrado e entre 16 e 1024 px. Usado no separador do navegador e metadados públicos."
        currentUrl={faviconUrl}
      />
    </div>
  );
}
