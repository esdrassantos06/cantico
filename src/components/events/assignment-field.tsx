"use client";

import { useState } from "react";
import { SelectMenu } from "@/components/ui/select-menu";
import { INSTRUMENT_TAGS } from "@/lib/events/policy";
import { cn } from "@/lib/utils";

const OTHER_INSTRUMENT = "__other__";

function splitAssignment(value: string): {
  selected: string;
  custom: string;
} {
  const trimmed = value.trim();
  if (!trimmed) return { selected: "", custom: "" };
  if ((INSTRUMENT_TAGS as readonly string[]).includes(trimmed)) {
    return { selected: trimmed, custom: "" };
  }
  return { selected: OTHER_INSTRUMENT, custom: trimmed };
}

export function AssignmentField({
  id,
  label = "Instrumento",
  value,
  onChangeValue,
  disabled,
  error,
  required,
}: {
  id: string;
  label?: string;
  value: string;
  onChangeValue: (value: string) => void;
  disabled?: boolean;
  error?: string;
  required?: boolean;
}) {
  const initial = splitAssignment(value);
  const [selected, setSelected] = useState(initial.selected);
  const [custom, setCustom] = useState(initial.custom);
  const errorId = `${id}-error`;
  const isOther = selected === OTHER_INSTRUMENT;
  const selectedLabel = isOther
    ? "Outro instrumento"
    : selected || "Selecionar instrumento";

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      <SelectMenu
        id={id}
        value={selected}
        onValueChange={(next) => {
          setSelected(next);
          if (next === OTHER_INSTRUMENT) {
            onChangeValue(custom.trim());
          } else {
            onChangeValue(next);
          }
        }}
        ariaLabel={`${label}: ${selectedLabel}`}
        placeholder="Selecionar instrumento"
        disabled={disabled}
        options={[
          ...INSTRUMENT_TAGS.map((tag) => ({ value: tag, label: tag })),
          { value: OTHER_INSTRUMENT, label: "Outro instrumento" },
        ]}
      />
      {isOther ? (
        <div className="space-y-1.5">
          <label
            htmlFor={`${id}-custom`}
            className="text-xs font-medium text-muted-foreground"
          >
            Qual instrumento vai tocar?
          </label>
          <input
            id={`${id}-custom`}
            value={custom}
            onChange={(event) => {
              setCustom(event.target.value);
              onChangeValue(event.target.value);
            }}
            maxLength={80}
            disabled={disabled}
            required={required}
            placeholder="Ex.: Flauta, Saxofone, Violão e vocal"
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
