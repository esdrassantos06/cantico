"use client";

import {
  forwardRef,
  useRef,
  useState,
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

function isValidDateParts(day: number, month: number, year: number): boolean {
  if (
    !Number.isInteger(day) ||
    !Number.isInteger(month) ||
    !Number.isInteger(year) ||
    year < 1000 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toIsoDate(day: number, month: number, year: number): string {
  if (!isValidDateParts(day, month, year)) return "";
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseIsoOrBrDate(value: string | null | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (iso) {
    return toIsoDate(Number(iso[3]), Number(iso[2]), Number(iso[1]));
  }
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (br) {
    return toIsoDate(Number(br[1]), Number(br[2]), Number(br[3]));
  }
  return "";
}

function formatIsoToBrDate(iso: string): string {
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function maskDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

type DateFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  calendarLabel?: string;
};

export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(
  function DateField(
    {
      id,
      name,
      value,
      defaultValue,
      onValueChange,
      onBlur,
      disabled,
      required,
      className,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
      calendarLabel = "Abrir calendário",
      ...props
    },
    ref,
  ) {
    const initialIso = parseIsoOrBrDate(value ?? defaultValue);
    const [state, setState] = useState({
      iso: initialIso,
      text: formatIsoToBrDate(initialIso),
    });
    const externalIso = value === undefined ? null : parseIsoOrBrDate(value);
    const [lastExternalIso, setLastExternalIso] = useState(externalIso);
    if (externalIso !== null && externalIso !== lastExternalIso) {
      setLastExternalIso(externalIso);
      if (externalIso !== state.iso) {
        setState({
          iso: externalIso,
          text: formatIsoToBrDate(externalIso),
        });
      }
    }
    const pickerRef = useRef<HTMLInputElement>(null);
    const iso = state.iso;
    const text = state.text;

    function handleTextChange(nextText: string) {
      const masked = maskDateInput(nextText);
      const nextIso = masked.length === 10 ? parseIsoOrBrDate(masked) : "";
      setState((current) => ({
        iso: nextIso === current.iso ? current.iso : nextIso,
        text: masked,
      }));
      if (nextIso !== iso) onValueChange?.(nextIso);
    }

    function handlePickerChange(nextValue: string) {
      const nextIso = parseIsoOrBrDate(nextValue);
      setState({
        iso: nextIso,
        text: formatIsoToBrDate(nextIso),
      });
      onValueChange?.(nextIso);
    }

    function openPicker() {
      if (disabled) return;
      const picker = pickerRef.current;
      if (!picker) return;
      try {
        if (typeof picker.showPicker === "function") {
          picker.showPicker();
        } else {
          picker.focus();
          picker.click();
        }
      } catch {
        picker.focus();
        picker.click();
      }
    }

    return (
      <div className="relative w-full min-w-0 max-w-full">
        <input
          {...props}
          ref={ref}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="dd/mm/aaaa"
          pattern="\d{2}/\d{2}/\d{4}"
          title="Use o formato dd/mm/aaaa"
          required={required}
          disabled={disabled}
          value={text}
          onBlur={onBlur}
          onChange={(event) => handleTextChange(event.target.value)}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          className={cn(
            fieldClassName,
            "block w-full min-w-0 max-w-full pr-12 tabular-nums",
            className,
          )}
        />
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          value={iso}
          disabled={disabled}
          onChange={(event) => handlePickerChange(event.target.value)}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          aria-label={calendarLabel}
          className="absolute top-1/2 right-1 inline-flex size-9 shrink-0 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <CalendarDays className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  },
);

function parseTimeValue(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return "";
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return "";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function maskTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

type TimeFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  pickerLabel?: string;
};

export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(
  function TimeField(
    {
      id,
      name,
      value,
      defaultValue,
      onValueChange,
      onBlur,
      disabled,
      required,
      className,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
      pickerLabel = "Abrir seletor de hora",
      ...props
    },
    ref,
  ) {
    const initialTime = parseTimeValue(value ?? defaultValue);
    const [state, setState] = useState({
      time: initialTime,
      text: initialTime,
    });
    const externalTime = value === undefined ? null : parseTimeValue(value);
    const [lastExternalTime, setLastExternalTime] = useState(externalTime);
    if (externalTime !== null && externalTime !== lastExternalTime) {
      setLastExternalTime(externalTime);
      if (externalTime !== state.time) {
        setState({ time: externalTime, text: externalTime });
      }
    }
    const pickerRef = useRef<HTMLInputElement>(null);
    const time = state.time;
    const text = state.text;

    function handleTextChange(nextText: string) {
      const masked = maskTimeInput(nextText);
      const nextTime = masked.length === 5 ? parseTimeValue(masked) : "";
      setState((current) => ({
        time: nextTime === current.time ? current.time : nextTime,
        text: masked,
      }));
      if (nextTime !== time) onValueChange?.(nextTime);
    }

    function handlePickerChange(nextValue: string) {
      const nextTime = parseTimeValue(nextValue);
      setState({ time: nextTime, text: nextTime });
      onValueChange?.(nextTime);
    }

    function openPicker() {
      if (disabled) return;
      const picker = pickerRef.current;
      if (!picker) return;
      try {
        if (typeof picker.showPicker === "function") {
          picker.showPicker();
        } else {
          picker.focus();
          picker.click();
        }
      } catch {
        picker.focus();
        picker.click();
      }
    }

    return (
      <div className="relative w-full min-w-0 max-w-full">
        <input
          {...props}
          ref={ref}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="hh:mm"
          pattern="\d{2}:\d{2}"
          title="Use o formato hh:mm"
          required={required}
          disabled={disabled}
          value={text}
          onBlur={onBlur}
          onChange={(event) => handleTextChange(event.target.value)}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          className={cn(
            fieldClassName,
            "block w-full min-w-0 max-w-full pr-12 tabular-nums",
            className,
          )}
        />
        <input
          ref={pickerRef}
          type="time"
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          value={time}
          disabled={disabled}
          onChange={(event) => handlePickerChange(event.target.value)}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          aria-label={pickerLabel}
          className="absolute top-1/2 right-1 inline-flex size-9 shrink-0 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <Clock className="size-4" aria-hidden="true" />
        </button>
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

type FormDateFieldProps = DateFieldProps & {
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
}: FormDateFieldProps) {
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint}>
      {(describedBy) => (
        <DateField
          id={id}
          calendarLabel={`Abrir calendário de ${label}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
      )}
    </FieldFrame>
  );
}

type FormTimeFieldProps = TimeFieldProps & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function FormTimeField({
  id,
  label,
  error,
  hint,
  ...props
}: FormTimeFieldProps) {
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint}>
      {(describedBy) => (
        <TimeField
          id={id}
          pickerLabel={`Abrir seletor de hora de ${label}`}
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
