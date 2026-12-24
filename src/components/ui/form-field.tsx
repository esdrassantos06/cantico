import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const baseFieldClassName =
  "w-full h-11 rounded-lg border border-input bg-background px-3.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const invalidFieldClassName =
  "user-invalid:border-destructive user-invalid:focus-visible:ring-destructive/30";

export const fieldClassName = `${baseFieldClassName} ${invalidFieldClassName}`;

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
        "text-sm",
        tone === "error" ? "text-destructive" : "text-primary",
      )}
    >
      {message}
    </p>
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
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className="space-y-1.5 relative">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          baseFieldClassName,
          !suppressInvalid && invalidFieldClassName,
          className,
        )}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="absolute left-0 top-full z-10 text-xs leading-4 text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
