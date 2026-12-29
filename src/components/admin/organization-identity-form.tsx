"use client";

import { useRef, useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, ImageIcon, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { FileField } from "@/components/ui/form-controls";
import {
  clearOrganizationIdentityAction,
  updateOrganizationBrandNameVisibilityAction,
  updateOrganizationLogoInvertAction,
  uploadOrganizationIdentityAction,
} from "@/app/admin/configuracoes/identity-actions";
import {
  LOGO_INVERT_OPTIONS,
  shouldInvertLogo,
  type LogoInvertTheme,
} from "@/lib/brand/logo-invert";
import type { IdentityAssetKind } from "@/lib/storage/image-validation";
import { cn } from "@/lib/utils";

type LogoAssetKind = "logo-small" | "logo-large";

function AssetForm({
  kind,
  label,
  description,
  currentUrl,
  invert,
}: {
  kind: IdentityAssetKind;
  label: string;
  description: string;
  currentUrl: string | null;
  invert?: { asset: LogoAssetKind; initialTheme: LogoInvertTheme };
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
      toast.success(
        kind === "favicon" ? "Favicon atualizado." : `${label} atualizada.`,
      );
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
      toast.success(
        kind === "favicon" ? "Favicon removido." : `${label} removida.`,
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-background p-4">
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
              kind === "favicon"
                ? "size-10 rounded-lg border border-border bg-card object-contain p-1.5"
                : "h-10 w-auto max-w-40 rounded-lg border border-border bg-card object-contain p-1.5"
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
        noValidate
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
      {invert && currentUrl ? (
        <LogoInvertForm
          asset={invert.asset}
          label={label}
          logoUrl={currentUrl}
          initialTheme={invert.initialTheme}
        />
      ) : null}
    </div>
  );
}

function LogoInvertForm({
  asset,
  label,
  logoUrl,
  initialTheme,
}: {
  asset: LogoAssetKind;
  label: string;
  logoUrl: string;
  initialTheme: LogoInvertTheme;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<LogoInvertTheme>(initialTheme);
  const [pending, startTransition] = useTransition();
  const labelLower = label.toLowerCase();

  function selectTheme(nextTheme: LogoInvertTheme) {
    if (pending || nextTheme === theme) return;
    const previous = theme;
    setTheme(nextTheme);
    startTransition(async () => {
      const result = await updateOrganizationLogoInvertAction({
        asset,
        theme: nextTheme,
      });
      if (result.error) {
        setTheme(previous);
        toast.error(result.error);
        return;
      }
      toast.success(`Inversão da ${labelLower} atualizada.`, {
        duration: 1500,
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div>
        <p className="text-xs font-medium">Inverter cores desta logo</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
          Aplica-se apenas à {labelLower}. Inverte a imagem no tema indicado
          para continuar visível no fundo.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {(["light", "dark"] as const).map((mode) => (
          <div
            key={mode}
            className={cn(
              "flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-border p-3",
              mode === "light" ? "bg-[#fcfcfa]" : "bg-[#111214]",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt=""
              className="h-9 w-auto max-w-full object-contain"
              style={{
                filter: shouldInvertLogo(theme, mode) ? "invert(1)" : undefined,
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

      <div
        role="radiogroup"
        aria-label={`Inverter cores da ${labelLower}`}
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

function BrandNameVisibilityToggle({
  initialHidden,
}: {
  initialHidden: boolean;
}) {
  const router = useRouter();
  const [hidden, setHidden] = useState(initialHidden);
  const [pending, startTransition] = useTransition();

  function toggle() {
    if (pending) return;
    const next = !hidden;
    const previous = hidden;
    setHidden(next);
    startTransition(async () => {
      const result = await updateOrganizationBrandNameVisibilityAction({
        hidden: next,
      });
      if (result.error) {
        setHidden(previous);
        toast.error(result.error);
        return;
      }
      toast.success(
        next
          ? "O nome deixou de aparecer no cabeçalho."
          : "O nome voltou a aparecer no cabeçalho.",
        { duration: 1500 },
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Ocultar nome no cabeçalho</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          Mostra apenas a logo no cabeçalho da aplicação e das páginas públicas.
          O nome continua nos títulos, emails e metadados. Sem logo, aparece
          apenas o ícone padrão.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={hidden}
        aria-label="Ocultar nome da organização no cabeçalho"
        onClick={toggle}
        disabled={pending}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-wait disabled:opacity-60",
          hidden
            ? "border-transparent bg-primary"
            : "border-border bg-secondary",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block size-4 rounded-full bg-background shadow-sm transition-transform",
            hidden ? "translate-x-4.5" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}

export function OrganizationIdentityForm({
  organizationName,
  logoSmallUrl,
  logoLargeUrl,
  faviconUrl,
  logoSmallInvertTheme,
  logoLargeInvertTheme,
  hideBrandName,
}: {
  organizationName: string;
  logoSmallUrl: string | null;
  logoLargeUrl: string | null;
  faviconUrl: string | null;
  logoSmallInvertTheme: LogoInvertTheme;
  logoLargeInvertTheme: LogoInvertTheme;
  hideBrandName: boolean;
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
        substitui o Cântico na aplicação, páginas públicas e emails. A logo
        pequena aparece no computador e a grande no telemóvel; cada uma tem a
        sua própria inversão de cores. O favicon é usado apenas no separador do
        navegador.
      </p>
      <BrandNameVisibilityToggle initialHidden={hideBrandName} />
      <AssetForm
        kind="logo-small"
        label="Logo pequena"
        description="Aparece no computador: barra lateral da aplicação e cabeçalho das páginas públicas. PNG, JPG, WEBP ou SVG até 1 MB, entre 32 x 32 e 4096 x 2048 px e com proporção até 20:1."
        currentUrl={logoSmallUrl}
        invert={{
          asset: "logo-small",
          initialTheme: logoSmallInvertTheme,
        }}
      />
      <AssetForm
        kind="logo-large"
        label="Logo grande"
        description="Aparece no telemóvel: cabeçalho da aplicação e das páginas públicas. PNG, JPG, WEBP ou SVG até 1 MB, entre 32 x 32 e 4096 x 2048 px e com proporção até 20:1."
        currentUrl={logoLargeUrl}
        invert={{
          asset: "logo-large",
          initialTheme: logoLargeInvertTheme,
        }}
      />
      <AssetForm
        kind="favicon"
        label="Favicon"
        description="Usado apenas no separador do navegador e nos ícones de metadados. PNG, JPG, WEBP, SVG ou ICO até 1 MB, quadrado e entre 16 e 1024 px. Não substitui nenhuma logo."
        currentUrl={faviconUrl}
      />
    </div>
  );
}
