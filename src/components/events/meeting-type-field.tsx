"use client";

import { Check } from "lucide-react";
import {
  MEETING_TYPES,
  MEETING_TYPE_LABELS,
  type MeetingType,
} from "@/lib/events/policy";
import { cn } from "@/lib/utils";

interface MeetingTypeFieldProps {
  id: string;
  value: MeetingType[];
  onChangeValue: (value: MeetingType[]) => void;
  disabled?: boolean;
  error?: string;
}

export function MeetingTypeField({
  id,
  value,
  onChangeValue,
  disabled,
  error,
}: MeetingTypeFieldProps) {
  const errorId = `${id}-error`;

  function toggle(type: MeetingType) {
    const next = value.includes(type)
      ? value.filter((item) => item !== type)
      : [...value, type];
    onChangeValue(next);
  }

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
        <p id={`${id}-label`} className="text-sm font-medium text-foreground">
          Tipo de reunião
          <span className="text-destructive"> *</span>
        </p>
        <p className="text-[11px] text-muted-foreground">
          Pode escolher mais do que um
        </p>
      </div>
      <div
        id={id}
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? errorId : undefined}
        className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
      >
        {MEETING_TYPES.map((type) => {
          const active = value.includes(type);
          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => toggle(type)}
              className={cn(
                "inline-flex min-h-11 w-full items-center justify-start gap-1.5 rounded-full border px-3.5 text-left text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:justify-center sm:text-center",
                active
                  ? "border-primary/40 bg-accent text-accent-foreground"
                  : "border-border bg-secondary/50 text-foreground hover:bg-secondary",
              )}
            >
              {active ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : null}
              {MEETING_TYPE_LABELS[type]}
            </button>
          );
        })}
      </div>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-[11px] leading-4 font-medium text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
