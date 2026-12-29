"use client";

import { useState, type ReactNode } from "react";
import {
  useController,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { SelectMenu, type SelectMenuOption } from "@/components/ui/select-menu";

type SharedSelectProps = {
  id?: string;
  options: SelectMenuOption[];
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: string;
  required?: boolean;
};

export function FormSelect({
  id,
  name,
  defaultValue = "",
  value,
  onValueChange,
  options,
  ariaLabel,
  placeholder,
  disabled,
  className,
  error,
  required,
}: SharedSelectProps & {
  name?: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const current = value ?? internal;
  const errorId = id ? `${id}-error` : undefined;
  return (
    <div className="w-full min-w-0 max-w-full space-y-1">
      {name ? <input type="hidden" name={name} value={current} /> : null}
      <SelectMenu
        id={id}
        value={current}
        onValueChange={(next) => {
          if (value === undefined) setInternal(next);
          onValueChange?.(next);
        }}
        options={options}
        ariaLabel={ariaLabel}
        placeholder={placeholder}
        disabled={disabled}
        className={className}
        ariaInvalid={Boolean(error)}
        ariaDescribedBy={error ? errorId : undefined}
        required={required}
      />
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

export function RhfSelect<TFieldValues extends FieldValues>({
  control,
  name,
  ...props
}: SharedSelectProps & {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
}) {
  const { field, fieldState } = useController({ control, name });
  const value =
    typeof field.value === "string"
      ? field.value
      : field.value === null || field.value === undefined
        ? ""
        : String(field.value);
  return (
    <FormSelect
      {...props}
      value={value}
      onValueChange={(next) => {
        field.onChange(next);
      }}
      error={props.error ?? fieldState.error?.message}
    />
  );
}

export function SelectFieldLabel({
  htmlFor,
  children,
  error,
}: {
  htmlFor?: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-muted-foreground"
      >
        {children}
      </label>
      {error ? (
        <p
          role="alert"
          className="text-right text-[11px] leading-4 font-medium text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
