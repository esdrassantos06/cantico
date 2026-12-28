"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Select } from "@base-ui/react/select";
import {
  Building2,
  Check,
  ChevronDown,
  CornerDownRight,
  LayoutGrid,
} from "lucide-react";
import { toast } from "sonner";
import {
  getOrganizationSwitcherAction,
  setActiveOrganizationAction,
} from "@/app/organizacoes/actions";
import {
  ORGANIZATION_ROLE_LABELS,
  organizationAccessLabel,
} from "@/lib/organizations/labels";
import { cn } from "@/lib/utils";

export type OrganizationSwitcherData = {
  activeOrganizationId: string;
  role: string;
  enabledModules: string[];
  organizations: {
    id: string;
    name: string;
    kind: string;
    parentId: string | null;
    role: string;
    inherited: boolean;
  }[];
};

function orderOrganizations<
  T extends { id: string; name: string; parentId: string | null },
>(organizations: T[]): T[] {
  const roots = organizations
    .filter((item) => item.parentId === null)
    .sort((left, right) => left.name.localeCompare(right.name));
  const children = organizations.filter((item) => item.parentId !== null);
  const ordered: T[] = [];
  const seen = new Set<string>();
  for (const root of roots) {
    ordered.push(root);
    seen.add(root.id);
    for (const child of children
      .filter((item) => item.parentId === root.id)
      .sort((left, right) => left.name.localeCompare(right.name))) {
      ordered.push(child);
      seen.add(child.id);
    }
  }
  for (const item of children) {
    if (!seen.has(item.id)) ordered.push(item);
  }
  return ordered;
}

export function OrganizationSwitcher({
  className,
  initialData,
}: {
  className?: string;
  initialData?: OrganizationSwitcherData;
}) {
  const router = useRouter();
  const [fetchedData, setFetchedData] =
    useState<OrganizationSwitcherData | null>(null);
  const [pending, startTransition] = useTransition();
  const data = initialData ?? fetchedData;

  useEffect(() => {
    if (initialData) return;
    let active = true;
    void getOrganizationSwitcherAction().then((result) => {
      if (!active || "error" in result) return;
      setFetchedData({
        activeOrganizationId: result.activeOrganizationId,
        role: result.role,
        enabledModules: result.enabledModules,
        organizations: result.organizations,
      });
    });
    return () => {
      active = false;
    };
  }, [initialData]);

  if (
    !data ||
    (data.organizations.length < 2 && data.role !== "master")
  ) {
    return null;
  }

  function handleChange(organizationId: string) {
    if (!data || pending) return;
    if (organizationId === "__all__") {
      router.push("/organizacoes");
      return;
    }
    if (organizationId === data.activeOrganizationId) return;
    startTransition(async () => {
      const result = await setActiveOrganizationAction(organizationId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      router.replace("/");
      router.refresh();
    });
  }

  const activeOrganization = data.organizations.find(
    (organization) => organization.id === data.activeOrganizationId,
  );
  const activeParent = activeOrganization?.parentId
    ? data.organizations.find(
        (organization) => organization.id === activeOrganization.parentId,
      )
    : null;
  const activeLabel = activeParent
    ? `${activeParent.name} · ${activeOrganization?.name ?? ""}`
    : (activeOrganization?.name ?? "Organização");

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Select.Root
        value={data.activeOrganizationId}
        onValueChange={(value) => handleChange(String(value))}
        disabled={pending}
      >
        <Select.Trigger
          aria-label={`Organização ativa: ${activeLabel}. Mudar de organização`}
          title={activeLabel}
          className="relative flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card pr-8 pl-9 text-left text-xs font-semibold text-foreground shadow-sm transition-[border-color,box-shadow,background-color] hover:border-primary/40 hover:bg-accent/40 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 data-popup-open:border-ring data-popup-open:ring-2 data-popup-open:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Building2
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary"
            aria-hidden="true"
          />
          <Select.Value className="min-w-0 flex-1 truncate">
            {activeLabel}
          </Select.Value>
          <Select.Icon className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 text-muted-foreground">
            <ChevronDown className="size-4" aria-hidden="true" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            side="bottom"
            align="start"
            sideOffset={6}
            alignItemWithTrigger={false}
            className="z-[70] outline-none"
          >
            <Select.Popup className="max-h-72 min-w-[220px] max-w-[min(320px,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none">
              <Select.List className="space-y-0.5">
                {orderOrganizations(data.organizations).map((organization) => {
                  const isChild = organization.parentId !== null;
                  return (
                    <Select.Item
                      key={organization.id}
                      value={organization.id}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-3 rounded-lg py-2 pr-2.5 text-xs leading-tight outline-none select-none data-highlighted:bg-secondary data-selected:font-semibold",
                        isChild ? "pl-7" : "pl-2.5",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {isChild ? (
                          <CornerDownRight
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        ) : (
                          <Building2
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                        <span className="min-w-0">
                          <span className="block truncate">
                            {organization.name}
                          </span>
                          <span className="mt-0.5 block truncate text-[10px] font-normal text-muted-foreground">
                            {isChild ? "Suborganização · " : ""}
                            {ORGANIZATION_ROLE_LABELS[
                              organization.role as keyof typeof ORGANIZATION_ROLE_LABELS
                            ] ?? organization.role}{" "}
                            ·{" "}
                            {organizationAccessLabel({
                              role: organization.role,
                              inherited: organization.inherited,
                            })}
                          </span>
                        </span>
                      </span>
                      <Select.ItemIndicator className="shrink-0 text-primary">
                        <Check className="size-3.5" aria-hidden="true" />
                      </Select.ItemIndicator>
                    </Select.Item>
                  );
                })}
                <Select.Separator className="my-1 h-px bg-border" />
                <Select.Item
                  value="__all__"
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs leading-tight font-medium outline-none select-none data-highlighted:bg-secondary"
                >
                  <LayoutGrid
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block">Todas as organizações</span>
                    <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">
                      Ver contextos, papéis e módulos
                    </span>
                  </span>
                </Select.Item>
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Link
        href="/organizacoes"
        aria-label="Ver todas as organizações"
        title="Ver todas as organizações"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm transition-[border-color,background-color,color] hover:border-primary/40 hover:bg-accent/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <LayoutGrid className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
