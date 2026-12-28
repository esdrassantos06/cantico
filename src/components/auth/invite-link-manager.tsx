"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Link2, Trash2, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import {
  approvePendingMemberAction,
  createMemberInviteLinkAction,
  rejectPendingMemberAction,
  revokeMemberInviteLinkAction,
} from "@/app/admin/convites/invite-link-actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function InviteLinkManager({
  links,
  pending,
}: {
  links: {
    id: string;
    expiresAt: string;
    createdAt: string;
    createdByName: string | null;
  }[];
  pending: { id: string; name: string; email: string; createdAt: string }[];
}) {
  const router = useRouter();
  const [pendingAction, startTransition] = useTransition();
  const [generated, setGenerated] = useState<{
    id: string;
    url: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);

  function createLink() {
    if (pendingAction) return;
    startTransition(async () => {
      const result = await createMemberInviteLinkAction();
      if (result.error || !result.url || !result.linkId) {
        toast.error(result.error ?? "Não foi possível criar o link.");
        return;
      }
      setGenerated({ id: result.linkId, url: result.url });
      setCopied(false);
      toast.success("Link criado. Válido por 1 hora.");
      router.refresh();
    });
  }

  async function copyLink() {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated.url);
      setCopied(true);
      toast.success("Link copiado.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar. Copie manualmente.");
    }
  }

  function revokeLink() {
    if (!revokeId || pendingAction) return;
    startTransition(async () => {
      const result = await revokeMemberInviteLinkAction({ linkId: revokeId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setRevokeId(null);
      if (generated?.id === revokeId) setGenerated(null);
      toast.success("Link revogado.");
      router.refresh();
    });
  }

  function approve(pendingId: string) {
    if (pendingAction) return;
    startTransition(async () => {
      const result = await approvePendingMemberAction({ pendingId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Membro aprovado e adicionado à organização.");
      router.refresh();
    });
  }

  function reject() {
    if (!rejectId || pendingAction) return;
    startTransition(async () => {
      const result = await rejectPendingMemberAction({ pendingId: rejectId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setRejectId(null);
      toast.success("Pedido rejeitado.");
      router.refresh();
    });
  }

  const generatedUrl =
    generated && links.some((link) => link.id === generated.id)
      ? generated.url
      : null;

  return (
    <div className="space-y-4">
      <div className="surface space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Link2 className="size-4 text-primary" aria-hidden="true" />
            Link de convite de membros
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Link reutilizável e ilimitado, válido por 1 hora. Quem se registar
            fica com conta pendente e papel de membro até aprovação de um
            administrador.
          </p>
        </div>
        <button
          type="button"
          onClick={createLink}
          disabled={pendingAction}
          className="btn btn-primary w-full sm:w-auto"
        >
          {pendingAction ? "A criar..." : "Criar link de convite"}
        </button>
        {generatedUrl ? (
          <div className="space-y-2 rounded-xl border border-primary/30 bg-accent/40 p-3.5">
            <p className="text-xs font-medium text-accent-foreground">
              Copie agora: o link não volta a ser mostrado por segurança.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={generatedUrl}
                aria-label="Link de convite criado"
                className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => void copyLink()}
                className="btn btn-secondary btn-sm shrink-0"
              >
                {copied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {copied ? "Copiado" : "Copiar link"}
              </button>
            </div>
          </div>
        ) : null}
        {links.length > 0 ? (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-xs font-medium text-muted-foreground">
              Links ativos ({links.length})
            </p>
            <div className="divide-y divide-border rounded-xl border border-border">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium">
                      Expira em {link.expiresAt}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Criado em {link.createdAt}
                      {link.createdByName ? ` por ${link.createdByName}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevokeId(link.id)}
                    disabled={pendingAction}
                    className="btn btn-outline btn-sm shrink-0 text-destructive"
                  >
                    Revogar
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {pending.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="section-title">Pedidos pendentes</h3>
            <span className="chip font-mono tabular-nums">
              {pending.length}
            </span>
          </div>
          <div className="surface divide-y divide-border overflow-hidden">
            {pending.map((request) => (
              <div
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{request.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {request.email} · pedido em {request.createdAt}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => approve(request.id)}
                    disabled={pendingAction}
                    className="btn btn-primary btn-sm"
                  >
                    <UserCheck className="size-3.5" aria-hidden="true" />
                    Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectId(request.id)}
                    disabled={pendingAction}
                    className="btn btn-outline btn-sm text-destructive"
                  >
                    <UserX className="size-3.5" aria-hidden="true" />
                    Rejeitar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(revokeId)}
        onOpenChange={(open) => {
          if (!open) setRevokeId(null);
        }}
        title="Revogar link de convite?"
        description="O link deixa de funcionar imediatamente para novos registos. Quem já se registou pendente mantém o pedido."
        confirmLabel="Revogar link"
        pendingLabel="A revogar..."
        onConfirm={revokeLink}
        pending={pendingAction}
        icon={<Trash2 className="size-4.5" aria-hidden="true" />}
      />
      <ConfirmDialog
        open={Boolean(rejectId)}
        onOpenChange={(open) => {
          if (!open) setRejectId(null);
        }}
        title="Rejeitar pedido de membro?"
        description="O pedido é removido e o email pode voltar a registar-se com outro link válido."
        confirmLabel="Rejeitar pedido"
        pendingLabel="A rejeitar..."
        onConfirm={reject}
        pending={pendingAction}
        icon={<UserX className="size-4.5" aria-hidden="true" />}
      />
    </div>
  );
}
