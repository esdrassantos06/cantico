import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const baseFieldClassName =
  "w-full min-w-0 max-w-full h-11 rounded-lg border border-input bg-background px-3.5 text-sm transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50";

const invalidFieldClassName =
  "user-invalid:border-destructive user-invalid:focus-visible:ring-destructive/30 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/30";

export const fieldClassName = `${baseFieldClassName} ${invalidFieldClassName}`;

export const textareaClassName =
  "w-full min-w-0 max-w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 user-invalid:border-destructive user-invalid:focus-visible:ring-destructive/30 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/30";

export function FormMessage({
  message,
  tone = "error",
}: {
  message?: string;
  tone?: "error" | "success";
}) {
  if (!message) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "motion-fade flex items-start gap-1.5 rounded-lg px-3 py-2 text-sm leading-relaxed",
        tone === "error"
          ? "bg-destructive/8 text-destructive"
          : "bg-success/10 text-success",
      )}
    >
      {message}
    </p>
  );
}

export function FieldLabelRow({
  id,
  label,
  error,
}: {
  id: string;
  label: string;
  error?: string;
}) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3">
      <label
        htmlFor={id}
        className="min-w-0 text-sm font-medium text-foreground"
      >
        {label}
      </label>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="motion-fade min-w-0 text-right text-[11px] leading-4 font-medium text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  suppressInvalid?: boolean;
}

export function FormField({
  id,
  label,
  error,
  hint,
  className,
  suppressInvalid = false,
  ...props
}: FormFieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-1.5">
      <FieldLabelRow id={id} label={label} error={error} />
      <input
        id={id}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(
          baseFieldClassName,
          !suppressInvalid && invalidFieldClassName,
          className,
        )}
      />
      {hint ? (
        <p
          id={`${id}-hint`}
          className="text-xs leading-relaxed text-muted-foreground"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
