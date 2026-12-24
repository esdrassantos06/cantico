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
  return (
    <p
      role={message ? (tone === "error" ? "alert" : "status") : undefined}
      className={cn(
        "min-h-10 text-sm",
        message && (tone === "error" ? "text-destructive" : "text-primary"),
      )}
    >
      {message ?? "\u00a0"}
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
    <div className="space-y-1.5">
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
      <p
        id={describedBy}
        role={error ? "alert" : undefined}
        className={cn(
          "min-h-5 text-xs",
          error ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {error ?? hint ?? "\u00a0"}
      </p>
    </div>
  );
}
