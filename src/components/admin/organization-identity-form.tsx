"use client";

import { useRef, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { FileField } from "@/components/ui/form-controls";
import {
  clearOrganizationIdentityAction,
  uploadOrganizationIdentityAction,
} from "@/app/admin/configuracoes/identity-actions";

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

export function OrganizationIdentityForm({
  organizationName,
  logoUrl,
  faviconUrl,
}: {
  organizationName: string;
  logoUrl: string | null;
  faviconUrl: string | null;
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
      <AssetForm
        kind="favicon"
        label="Favicon"
        description="PNG, JPG, WEBP, SVG ou ICO até 1 MB, quadrado e entre 16 e 1024 px. Usado no separador do navegador e metadados públicos."
        currentUrl={faviconUrl}
      />
    </div>
  );
}
