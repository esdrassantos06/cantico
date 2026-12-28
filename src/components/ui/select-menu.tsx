"use client";

import type { ReactNode } from "react";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectMenuOption = {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  indent?: boolean;
  separatorBefore?: boolean;
};

export function SelectMenu({
  id,
  value,
  onValueChange,
  options,
  ariaLabel,
  disabled,
  placeholder = "Selecionar",
  className,
  popupClassName,
}: {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectMenuOption[];
  ariaLabel: string;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  popupClassName?: string;
}) {
  const selected = options.find((option) => option.value === value);
  return (
    <Select.Root
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "relative flex h-11 w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card pr-9 pl-3 text-left text-xs font-medium text-foreground shadow-sm transition-[border-color,box-shadow,background-color] hover:border-primary/40 hover:bg-accent/40 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 data-popup-open:border-ring data-popup-open:ring-2 data-popup-open:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        {selected?.icon ? (
          <span className="shrink-0 text-muted-foreground" aria-hidden="true">
            {selected.icon}
          </span>
        ) : null}
        <Select.Value className="min-w-0 flex-1 truncate">
          {selected?.label ?? placeholder}
        </Select.Value>
        <Select.Icon className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 text-muted-foreground">
          <ChevronDown className="size-4" aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          side="bottom"
          align="start"
          sideOffset={6}
          alignItemWithTrigger={false}
          className="z-70 outline-none"
        >
          <Select.Popup
            className={cn(
              "max-h-72 min-w-55 max-w-[min(360px,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none",
              popupClassName,
            )}
          >
            <Select.List className="space-y-0.5">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  disabled={disabled}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-lg py-2 pr-2.5 text-xs leading-tight outline-none select-none data-highlighted:bg-secondary data-selected:font-semibold",
                    option.indent || option.icon ? "pl-2.5" : "pl-2.5",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {option.icon ? (
                      <span
                        className="shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      >
                        {option.icon}
                      </span>
                    ) : null}
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      {option.description ? (
                        <span className="mt-0.5 block truncate text-[10px] font-normal text-muted-foreground">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <Select.ItemIndicator className="shrink-0 text-primary">
                    <Check className="size-3.5" aria-hidden="true" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
