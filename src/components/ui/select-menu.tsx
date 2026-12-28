"use client";

import type { ReactNode } from "react";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import {
  MENU_ITEM_CLASS,
  MENU_POPUP_CLASS,
} from "@/components/ui/menu-styles";
import { cn } from "@/lib/utils";

export type SelectMenuOption = {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  indent?: boolean;
  separatorBefore?: boolean;
  disabled?: boolean;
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
  ariaInvalid,
  ariaDescribedBy,
  required,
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
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  required?: boolean;
}) {
  const selected = options.find((option) => option.value === value);
  const selectedLabel = selected?.label ?? placeholder;
  const accessibleLabel =
    selectedLabel && ariaLabel.includes(selectedLabel)
      ? ariaLabel
      : `${ariaLabel}: ${selectedLabel}`;
  return (
    <Select.Root
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        aria-label={accessibleLabel}
        aria-invalid={ariaInvalid ? true : undefined}
        aria-describedby={ariaDescribedBy}
        aria-required={required ? true : undefined}
        className={cn(
          "relative flex h-11 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-input bg-background pr-9 pl-3 text-left text-xs font-medium text-foreground transition-[border-color,box-shadow,background-color] hover:border-ring/60 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 data-popup-open:border-ring data-popup-open:ring-2 data-popup-open:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60",
          ariaInvalid && "border-destructive/60",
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
          <Select.Popup className={cn(MENU_POPUP_CLASS, popupClassName)}>
            <Select.List className="space-y-0.5">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  disabled={disabled || option.disabled}
                  className={cn(
                    MENU_ITEM_CLASS,
                    option.indent && "pl-7",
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
