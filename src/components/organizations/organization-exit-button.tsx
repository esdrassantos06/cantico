"use client";

import { useTransition } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { setActiveOrganizationAction } from "@/app/organizacoes/actions";

export function OrganizationExitButton({
  rootOrganizationId,
}: {
  rootOrganizationId: string;
}) {
  const [pending, startTransition] = useTransition();

  function handleExit() {
    if (pending) return;
    startTransition(async () => {
      const result = await setActiveOrganizationAction(rootOrganizationId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      window.location.replace(`${window.location.origin}/`);
    });
  }

  return (
    <button
      type="button"
      onClick={handleExit}
      disabled={pending}
      className="btn btn-outline btn-sm disabled:cursor-not-allowed"
    >
      <ArrowLeft className="size-3.5" aria-hidden="true" />
      {pending ? "A sair..." : "Organização principal"}
    </button>
  );
}
