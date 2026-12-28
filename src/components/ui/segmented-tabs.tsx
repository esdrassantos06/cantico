"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { motion } from "motion/react";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type SegmentedTabItem = {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

export function nextEnabledTabValue(
  items: SegmentedTabItem[],
  currentValue: string,
  key: string,
): string | null {
  const enabled = items.filter((item) => !item.disabled);
  if (enabled.length === 0) return null;
  const currentIndex = enabled.findIndex((item) => item.value === currentValue);
  if (currentIndex < 0) return null;

  if (key === "Home") return enabled[0]?.value ?? null;
  if (key === "End") return enabled[enabled.length - 1]?.value ?? null;
  if (key === "ArrowRight" || key === "ArrowDown") {
    return enabled[(currentIndex + 1) % enabled.length]?.value ?? null;
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return (
      enabled[(currentIndex - 1 + enabled.length) % enabled.length]?.value ??
      null
    );
  }
  return null;
}

interface SegmentedTabsProps {
  idBase: string;
  ariaLabel: string;
  items: SegmentedTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  layoutId?: string;
  className?: string;
}

export function SegmentedTabs({
  idBase,
  ariaLabel,
  items,
  value,
  onValueChange,
  layoutId,
  className,
}: SegmentedTabsProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const next = nextEnabledTabValue(items, value, event.key);
    if (!next) return;
    event.preventDefault();
    onValueChange(next);
    document.getElementById(`${idBase}-tab-${next}`)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={className}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            id={`${idBase}-tab-${item.value}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`${idBase}-panel`}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onValueChange(item.value)}
            className={cn(
              "relative isolate inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium sm:px-4 transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && layoutId ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 -z-10 rounded-lg bg-background shadow-sm"
                transition={SPRING_SNAPPY}
              />
            ) : null}
            {item.icon ? (
              <span className="relative z-10 inline-flex" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span className="relative z-10">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
