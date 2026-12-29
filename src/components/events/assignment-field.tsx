"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { formatAssignment, parseAssignment } from "@/lib/events/assignment";
import { INSTRUMENT_TAGS, type InstrumentTag } from "@/lib/events/policy";
import { cn } from "@/lib/utils";

interface AssignmentFieldProps {
  id: string;
  label?: string;
  value: string;
  onChangeValue: (value: string) => void;
  disabled?: boolean;
  error?: string;
  required?: boolean;
}

export function AssignmentField({
  id,
  label = "Instrumentos e funções",
  value,
  onChangeValue,
  disabled,
  error,
  required,
}: AssignmentFieldProps) {
  const initial = parseAssignment(value);
  const [tags, setTags] = useState<InstrumentTag[]>(initial.tags);
  const [otherEnabled, setOtherEnabled] = useState(initial.other.length > 0);
  const [other, setOther] = useState(initial.other);
  const errorId = `${id}-error`;

  function update(
    nextTags: InstrumentTag[],
    nextOtherEnabled: boolean,
    nextOther: string,
  ) {
    setTags(nextTags);
    setOtherEnabled(nextOtherEnabled);
    setOther(nextOther);
    onChangeValue(
      formatAssignment(nextTags, nextOtherEnabled ? nextOther : ""),
    );
  }

  function toggleTag(tag: InstrumentTag) {
    const nextTags = tags.includes(tag)
      ? tags.filter((item) => item !== tag)
      : [...tags, tag];
    update(nextTags, otherEnabled, other);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p id={`${id}-label`} className="text-sm font-medium text-foreground">
          {label}
          {required ? <span className="text-destructive"> *</span> : null}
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
        className="flex flex-wrap gap-2"
      >
        {INSTRUMENT_TAGS.map((tag) => {
          const active = tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => toggleTag(tag)}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                active
                  ? "border-primary/40 bg-accent text-accent-foreground"
                  : "border-border bg-secondary/50 text-foreground hover:bg-secondary",
              )}
            >
              {active ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : null}
              {tag}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={otherEnabled}
          disabled={disabled}
          onClick={() => update(tags, !otherEnabled, other)}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            otherEnabled
              ? "border-primary/40 bg-accent text-accent-foreground"
              : "border-dashed border-border bg-background text-muted-foreground hover:bg-secondary",
          )}
        >
          {otherEnabled ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : null}
          Outro instrumento
        </button>
      </div>
      {otherEnabled ? (
        <div className="space-y-1.5">
          <label
            htmlFor={`${id}-custom`}
            className="text-xs font-medium text-muted-foreground"
          >
            Qual instrumento ou função?
          </label>
          <input
            id={`${id}-custom`}
            value={other}
            onChange={(event) => update(tags, otherEnabled, event.target.value)}
            maxLength={80}
            disabled={disabled}
            placeholder="Ex.: Flauta, Saxofone, Piano"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50",
              error && "border-destructive/60",
            )}
          />
        </div>
      ) : null}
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
