"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteOrganizationAction } from "@/app/admin/organizacoes/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";

export function DeleteOrganizationButton({
  organizationId,
  name,
  isSuborganization,
  className,
}: {
  organizationId: string;
  name: string;
  isSuborganization: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (pending) return;
    startTransition(async () => {
      const result = await deleteOrganizationAction({ organizationId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success(
        isSuborganization
          ? "Suborganização apagada."
          : "Organização apagada.",
      );
      if (result.contextChanged) {
        router.replace("/organizacoes");
        router.refresh();
      } else {
        router.refresh();
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        className={cn("btn btn-danger btn-sm shrink-0", className)}
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {isSuborganization ? "Apagar suborganização" : "Apagar organização"}
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Apagar ${isSuborganization ? "suborganização" : "organização"} ${name}?`}
        description={
          isSuborganization
            ? "Remove a suborganização e as associações dos membros. Os eventos desta suborganização passam a pertencer à organização principal. Esta ação não pode ser anulada."
            : "Remove a organização, membros, eventos, repertório, convites, auditoria e configurações associadas. Esta ação não pode ser anulada."
        }
        confirmLabel="Apagar"
        pendingLabel="Apagando..."
        onConfirm={handleConfirm}
        pending={pending}
        icon={<Trash2 className="size-4.5" aria-hidden="true" />}
      />
    </>
  );
}
