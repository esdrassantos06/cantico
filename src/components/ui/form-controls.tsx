"use client";

import {
  forwardRef,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { CalendarDays, Clock, Minus, Plus } from "lucide-react";
import { FieldLabelRow, fieldClassName } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

type FieldFrameProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: (describedBy: string | undefined) => ReactNode;
};

function FieldFrame({ id, label, error, hint, children }: FieldFrameProps) {
  const describedBy =
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <FieldLabelRow id={id} label={label} error={error} />
      {children(describedBy)}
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

type NativeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export const DateField = forwardRef<HTMLInputElement, NativeInputProps>(
  function DateField({ className, ...props }, ref) {
    return (
      <div className="relative w-full min-w-0 max-w-full">
        <CalendarDays
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          ref={ref}
          type="date"
          className={cn(
            fieldClassName,
            "block w-full min-w-0 max-w-full overflow-hidden appearance-none pl-10 tabular-nums `scheme-light `scheme-dark",
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);

export const TimeField = forwardRef<HTMLInputElement, NativeInputProps>(
  function TimeField({ className, ...props }, ref) {
    return (
      <div className="relative w-full min-w-0 max-w-full">
        <Clock
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          ref={ref}
          type="time"
          className={cn(
            fieldClassName,
            "block w-full min-w-0 max-w-full overflow-hidden appearance-none pl-10 tabular-nums scheme-light dark:scheme-dark",
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);

export const NumberField = forwardRef<HTMLInputElement, NativeInputProps>(
  function NumberField(
    { className, disabled, readOnly, ...props },
    forwardedRef,
  ) {
    const innerRef = useRef<HTMLInputElement>(null);

    function assignRef(node: HTMLInputElement | null) {
      innerRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    }

    function step(direction: 1 | -1) {
      const input = innerRef.current;
      if (!input || disabled || readOnly) return;
      if (direction > 0) {
        input.stepUp();
      } else {
        input.stepDown();
      }
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const invalid =
      props["aria-invalid"] === true || props["aria-invalid"] === "true";

    return (
      <div
        data-invalid={invalid || undefined}
        className="flex min-h-11 w-full min-w-0 max-w-full overflow-hidden rounded-lg border border-input bg-background transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40 data-[invalid=true]:border-destructive data-[invalid=true]:focus-within:ring-destructive/30"
      >
        <input
          ref={assignRef}
          type="number"
          inputMode="numeric"
          disabled={disabled}
          readOnly={readOnly}
          className={cn(
            "h-11 min-w-0 flex-1 border-0 bg-transparent px-3.5 text-sm tabular-nums transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
            className,
          )}
          {...props}
        />
        <div className="flex shrink-0 items-stretch border-l border-input">
          <button
            type="button"
            aria-label="Diminuir"
            tabIndex={-1}
            onClick={() => step(-1)}
            disabled={disabled || readOnly}
            className="flex w-11 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40"
          >
            <Minus className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Aumentar"
            tabIndex={-1}
            onClick={() => step(1)}
            disabled={disabled || readOnly}
            className="flex w-11 cursor-pointer items-center justify-center border-l border-input text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </div>
    );
  },
);

type FormControlProps = NativeInputProps & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function FormDateField({
  id,
  label,
  error,
  hint,
  ...props
}: FormControlProps) {
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint}>
      {(describedBy) => (
        <DateField
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
      )}
    </FieldFrame>
  );
}

export function FormTimeField({
  id,
  label,
  error,
  hint,
  ...props
}: FormControlProps) {
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint}>
      {(describedBy) => (
        <TimeField
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
      )}
    </FieldFrame>
  );
}

export function FormNumberField({
  id,
  label,
  error,
  hint,
  ...props
}: FormControlProps) {
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint}>
      {(describedBy) => (
        <NumberField
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
      )}
    </FieldFrame>
  );
}

export const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(function Checkbox({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="checkbox"
      className={cn(
        "size-4 shrink-0 rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});

export const ColorField = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(function ColorField({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="color"
      className={cn(
        "h-11 w-16 max-w-full shrink-0 cursor-pointer rounded-lg border border-input bg-background p-1 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});

export const FileField = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(function FileField({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="file"
      className={cn(
        "block min-h-11 w-full min-w-0 max-w-full cursor-pointer overflow-hidden rounded-lg border border-input bg-background px-3 py-2 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-secondary-foreground disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});
