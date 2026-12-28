"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { setActiveOrganizationAction } from "@/app/organizacoes/actions";

export function EnterOrganizationButton({
  organizationId,
  organizationName,
}: {
  organizationId: string;
  organizationName: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function enter() {
    if (pending) return;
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
    <button
      type="button"
      onClick={enter}
      disabled={pending}
      aria-label={`Abrir o contexto de ${organizationName}`}
      className="btn btn-outline btn-sm shrink-0 disabled:cursor-not-allowed"
    >
      {pending ? "A abrir..." : "Abrir contexto"}
      <ChevronRight className="size-3.5" aria-hidden="true" />
    </button>
  );
}
