"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { Copy, ExternalLink, Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  createEventShareAction,
  revokeEventShareAction,
} from "@/app/eventos/share-actions";
import { runViewTransition } from "@/lib/motion/view-transition";

interface EventShareControlsProps {
  eventId: string;
  eventName: string;
  hasActiveShare: boolean;
}

export function EventShareControls({
  eventId,
  eventName,
  hasActiveShare,
}: EventShareControlsProps) {
  const [active, setActive] = useState(hasActiveShare);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleCreate() {
    setPending(true);
    try {
      const result = await createEventShareAction(eventId);
      if (result.error || !result.token || !result.shareUrl) {
        toast.error(result.error ?? "Não foi possível criar o link público.");
        return;
      }
      await runViewTransition(() => {
        flushSync(() => {
          setActive(true);
          setShareUrl(result.shareUrl ?? null);
          setQrSvg(result.qrSvg ?? null);
        });
      });
      toast.success(
        "Link público criado. Copie-o agora: não será mostrado novamente.",
      );
    } catch {
      toast.error("Não foi possível criar o link público.");
    } finally {
      setPending(false);
    }
  }

  async function handleRevoke() {
    setPending(true);
    try {
      const result = await revokeEventShareAction(eventId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      await runViewTransition(() => {
        flushSync(() => {
          setActive(false);
          setShareUrl(null);
          setQrSvg(null);
        });
      });
      toast.success("Link público revogado.");
    } catch {
      toast.error("Não foi possível revogar o link público.");
    } finally {
      setPending(false);
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }

  return (
    <div
      className="space-y-3"
      style={{ viewTransitionName: "event-share-panel" }}
    >
      {shareUrl ? (
        <>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {qrSvg ? (
              <div
                role="img"
                aria-label={`QR code do link público de ${eventName}`}
                dangerouslySetInnerHTML={{ __html: qrSvg }}
                className="size-33 shrink-0 overflow-hidden rounded-xl border border-border bg-white p-2 [&_svg]:size-full"
              />
            ) : null}
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs font-medium text-foreground">{eventName}</p>
              <input
                readOnly
                aria-label="Link público do evento"
                value={shareUrl}
                onFocus={(event) => event.currentTarget.select()}
                className="h-11 w-full rounded-lg border border-input bg-background px-3.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Guarde este endereço e o QR code agora. Por segurança, apenas o
                hash fica guardado e o link não volta a ser mostrado.
              </p>
            </div>
          </div>
        </>
      ) : active ? (
        <p className="text-sm text-muted-foreground">
          Existe um link público ativo. Por segurança, o endereço não é mostrado
          novamente. Pode revogá-lo ou gerar um novo.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Crie um link somente de leitura para partilhar a escala.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {shareUrl ? (
          <>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="btn btn-primary btn-sm"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              Copiar link
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              Abrir link público
            </a>
          </>
        ) : null}
        {active ? (
          <>
            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={pending}
              className="btn btn-outline btn-sm disabled:cursor-not-allowed"
            >
              <Link2 className="size-3.5" aria-hidden="true" />
              Gerar novo link
            </button>
            <button
              type="button"
              onClick={() => void handleRevoke()}
              disabled={pending}
              className="btn btn-danger btn-sm disabled:cursor-not-allowed"
            >
              Revogar link
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => void handleCreate()}
            disabled={pending}
            className="btn btn-primary btn-sm disabled:cursor-not-allowed"
          >
            <Link2 className="size-3.5" aria-hidden="true" />
            Criar link público
          </button>
        )}
      </div>
    </div>
  );
}
