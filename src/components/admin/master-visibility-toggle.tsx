"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { setMasterOrganizationVisibilityAction } from "@/app/admin/master/actions";
import { cn } from "@/lib/utils";

export function MasterVisibilityToggle({
  organizationId,
  organizationName,
  visible,
}: {
  organizationId: string;
  organizationName: string;
  visible: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleToggle() {
    if (pending) return;
    const nextVisible = !visible;
    startTransition(async () => {
      const result = await setMasterOrganizationVisibilityAction({
        organizationId,
        visible: nextVisible,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(
        nextVisible
          ? `Passou a aparecer como membro em ${organizationName}.`
          : `Deixou de aparecer como membro em ${organizationName}.`,
      );
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={visible}
      aria-label={`Aparecer como membro em ${organizationName}`}
      onClick={handleToggle}
      disabled={pending}
      className="inline-flex h-11 items-center gap-2 rounded-lg px-0.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
          visible
            ? "border-transparent bg-primary"
            : "border-border bg-secondary",
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-background shadow-sm transition-transform",
            visible ? "translate-x-4.5" : "translate-x-0.5",
          )}
        />
      </span>
      Aparecer como membro
    </button>
  );
}
