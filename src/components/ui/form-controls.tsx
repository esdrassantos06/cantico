"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  Upload,
} from "lucide-react";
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

const MONTH_LABELS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const WEEKDAY_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function isValidDateParts(
  day: number,
  month: number,
  year: number,
): boolean {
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

export function toIsoDate(day: number, month: number, year: number): string {
  if (!isValidDateParts(day, month, year)) return "";
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
}

export function parseIsoParts(
  iso: string,
): { year: number; monthIndex: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidDateParts(day, month, year)) return null;
  return { year, monthIndex: month - 1, day };
}

export function parseIsoOrBrDate(value: string | null | undefined): string {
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

export function formatIsoToBrDate(iso: string): string {
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

export function maskDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function localTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getDate(), now.getMonth() + 1, now.getFullYear());
}

export function buildCalendarDays(
  year: number,
  monthIndex: number,
): Array<{
  iso: string;
  day: number;
  inMonth: boolean;
  monthIndex: number;
  year: number;
}> {
  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const mondayOffset = (firstWeekday + 6) % 7;
  const start = Date.UTC(year, monthIndex, 1 - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start + index * 86_400_000);
    const dayYear = date.getUTCFullYear();
    const dayMonth = date.getUTCMonth();
    const day = date.getUTCDate();
    return {
      iso: toIsoDate(day, dayMonth + 1, dayYear),
      day,
      inMonth: dayYear === year && dayMonth === monthIndex,
      monthIndex: dayMonth,
      year: dayYear,
    };
  });
}

function computePopoverPosition(
  rect: DOMRect,
  width: number,
  estimatedHeight: number,
): CSSProperties {
  const margin = 8;
  const gap = 6;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const resolvedWidth = Math.min(width, viewportWidth - margin * 2);
  const maxHeight = Math.max(160, viewportHeight - margin * 2);
  const resolvedHeight = Math.min(estimatedHeight, maxHeight);
  const left = Math.min(
    Math.max(rect.left, margin),
    Math.max(margin, viewportWidth - resolvedWidth - margin),
  );
  const spaceBelow = viewportHeight - rect.bottom - gap - margin;
  const spaceAbove = rect.top - gap - margin;
  let top: number;
  if (spaceBelow >= resolvedHeight) {
    top = rect.bottom + gap;
  } else if (spaceAbove >= resolvedHeight) {
    top = rect.top - gap - resolvedHeight;
  } else if (spaceBelow >= spaceAbove) {
    top = rect.bottom + gap;
  } else {
    top = rect.top - gap - resolvedHeight;
  }
  top = Math.min(
    Math.max(top, margin),
    Math.max(margin, viewportHeight - margin - resolvedHeight),
  );
  return {
    position: "fixed",
    top,
    left,
    width: resolvedWidth,
    maxHeight,
    zIndex: 70,
  };
}

function usePickerPopover(
  width: number,
  estimatedHeight: number,
  disabled?: boolean,
) {
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<CSSProperties>({ position: "fixed" });
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const reposition = useCallback(() => {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const measuredHeight = popoverRef.current?.getBoundingClientRect().height;
    setStyle(
      computePopoverPosition(
        rect,
        width,
        measuredHeight && measuredHeight > 0 ? measuredHeight : estimatedHeight,
      ),
    );
  }, [width, estimatedHeight]);

  const openPopover = useCallback(() => {
    if (disabled) return;
    reposition();
    setOpen(true);
  }, [disabled, reposition]);

  const closePopover = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    popoverRef.current?.focus();
    reposition();
    function handlePointer(event: PointerEvent) {
      const target = event.target as Node;
      if (
        anchorRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closePopover(true);
      }
    }
    function handleViewportChange() {
      reposition();
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, closePopover, reposition]);

  return {
    open,
    setOpen,
    style,
    anchorRef,
    triggerRef,
    popoverRef,
    popoverId,
    openPopover,
    closePopover,
  };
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
    const initialParts = parseIsoParts(initialIso);
    const [view, setView] = useState(() => {
      if (initialParts) {
        return {
          year: initialParts.year,
          monthIndex: initialParts.monthIndex,
        };
      }
      const now = new Date();
      return { year: now.getFullYear(), monthIndex: now.getMonth() };
    });
    const [viewMode, setViewMode] = useState<"days" | "months">("days");
    const {
      open,
      setOpen,
      style,
      anchorRef,
      triggerRef,
      popoverRef,
      popoverId,
      openPopover,
      closePopover,
    } = usePickerPopover(304, 382, disabled);
    const iso = state.iso;
    const text = state.text;
    const todayIso = localTodayIso();
    const todayParts = parseIsoParts(todayIso);
    const days = buildCalendarDays(view.year, view.monthIndex);

    function handleTextChange(nextText: string) {
      const masked = maskDateInput(nextText);
      const nextIso = masked.length === 10 ? parseIsoOrBrDate(masked) : "";
      setState((current) => ({
        iso: nextIso === current.iso ? current.iso : nextIso,
        text: masked,
      }));
      if (nextIso !== iso) onValueChange?.(nextIso);
    }

    function syncViewToIso(nextIso: string) {
      const parts = parseIsoParts(nextIso);
      if (parts) {
        setView({ year: parts.year, monthIndex: parts.monthIndex });
      } else {
        const now = new Date();
        setView({ year: now.getFullYear(), monthIndex: now.getMonth() });
      }
    }

    function handleTogglePopover() {
      if (open) {
        setOpen(false);
        return;
      }
      syncViewToIso(iso);
      setViewMode("days");
      openPopover();
    }

    function selectDate(nextIso: string) {
      if (!nextIso) return;
      setState({ iso: nextIso, text: formatIsoToBrDate(nextIso) });
      onValueChange?.(nextIso);
      closePopover(true);
    }

    function shiftMonth(direction: -1 | 1) {
      setView((current) => {
        const next = new Date(
          Date.UTC(current.year, current.monthIndex + direction, 1),
        );
        return {
          year: next.getUTCFullYear(),
          monthIndex: next.getUTCMonth(),
        };
      });
    }

    function shiftYear(direction: -1 | 1) {
      setView((current) => ({
        ...current,
        year: current.year + direction,
      }));
    }

    function clearDate() {
      setState({ iso: "", text: "" });
      onValueChange?.("");
      closePopover(true);
    }

    return (
      <div ref={anchorRef} className="relative w-full min-w-0 max-w-full">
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
        <input type="hidden" name={name} value={iso} disabled={disabled} />
        <button
          ref={triggerRef}
          type="button"
          onClick={handleTogglePopover}
          disabled={disabled}
          aria-label={calendarLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? popoverId : undefined}
          className="absolute top-1/2 right-1 inline-flex size-9 shrink-0 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <CalendarDays className="size-4" aria-hidden="true" />
        </button>
        {open
          ? createPortal(
              <div
                ref={popoverRef}
                id={popoverId}
                role="dialog"
                aria-label="Calendário"
                tabIndex={-1}
                style={style}
                className="motion-fade max-h-[calc(100vh-1rem)] overflow-y-auto rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl outline-none"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        viewMode === "days" ? shiftMonth(-1) : shiftYear(-1)
                      }
                      aria-label={
                        viewMode === "days" ? "Mês anterior" : "Ano anterior"
                      }
                      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </button>
                    {viewMode === "days" ? (
                      <button
                        type="button"
                        onClick={() => setViewMode("months")}
                        aria-label="Escolher mês e ano"
                        className="min-h-9 min-w-0 rounded-lg px-2 text-sm font-semibold capitalize transition-colors hover:bg-secondary"
                      >
                        {MONTH_LABELS[view.monthIndex]} {view.year}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setViewMode("days")}
                        aria-label="Voltar ao calendário"
                        className="min-h-9 min-w-0 rounded-lg px-2 text-sm font-semibold tabular-nums transition-colors hover:bg-secondary"
                      >
                        {view.year}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        viewMode === "days" ? shiftMonth(1) : shiftYear(1)
                      }
                      aria-label={
                        viewMode === "days" ? "Mês seguinte" : "Ano seguinte"
                      }
                      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  {viewMode === "days" ? (
                    <div className="grid grid-cols-7 gap-0.5 text-center">
                      {WEEKDAY_LABELS.map((label) => (
                        <span
                          key={label}
                          className="py-1 text-[11px] font-medium text-muted-foreground"
                          aria-hidden="true"
                        >
                          {label}
                        </span>
                      ))}
                      {days.map((item) => {
                        const selected = item.iso === iso;
                        const isToday = item.iso === todayIso;
                        return (
                          <button
                            key={item.iso}
                            type="button"
                            onClick={() => selectDate(item.iso)}
                            aria-label={`${item.day} de ${MONTH_LABELS[item.monthIndex]} de ${item.year}`}
                            aria-pressed={selected}
                            className={cn(
                              "inline-flex size-9 items-center justify-center rounded-lg text-sm tabular-nums transition-colors",
                              selected
                                ? "bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                                : "hover:bg-secondary hover:text-foreground",
                              !selected &&
                                !item.inMonth &&
                                "text-muted-foreground/50",
                              !selected &&
                                isToday &&
                                "font-semibold text-foreground ring-1 ring-primary/50",
                            )}
                          >
                            {item.day}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-1">
                      {MONTH_LABELS.map((label, index) => {
                        const selected = index === view.monthIndex;
                        const isCurrentMonth =
                          view.year === todayParts?.year &&
                          index === todayParts?.monthIndex;
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => {
                              setView((current) => ({
                                ...current,
                                monthIndex: index,
                              }));
                              setViewMode("days");
                            }}
                            aria-pressed={selected}
                            className={cn(
                              "min-h-10 rounded-lg px-2 text-sm capitalize transition-colors",
                              selected
                                ? "bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                                : "hover:bg-secondary hover:text-foreground",
                              !selected &&
                                isCurrentMonth &&
                                "font-semibold text-foreground ring-1 ring-primary/50",
                            )}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-border pt-2.5">
                    <button
                      type="button"
                      onClick={clearDate}
                      className="min-h-9 rounded-lg px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => selectDate(todayIso)}
                      className="min-h-9 rounded-lg bg-secondary px-3 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
                    >
                      Hoje
                    </button>
                  </div>
                </div>
              </div>,
              document.body,
            )
          : null}
      </div>
    );
  },
);

export function parseTimeValue(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return "";
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return "";
  return `${pad2(hour)}:${pad2(minute)}`;
}

export function maskTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, index) => pad2(index));
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, index) => pad2(index));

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
    const {
      open,
      setOpen,
      style,
      anchorRef,
      triggerRef,
      popoverRef,
      popoverId,
      openPopover,
      closePopover,
    } = usePickerPopover(224, 320, disabled);
    const hourListRef = useRef<HTMLDivElement>(null);
    const minuteListRef = useRef<HTMLDivElement>(null);
    const timeSnapshotRef = useRef("");
    const time = state.time;
    const text = state.text;
    const selectedHour = time.slice(0, 2);
    const selectedMinute = time.slice(3, 5);
    const now = new Date();
    const currentTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

    function handleTextChange(nextText: string) {
      const masked = maskTimeInput(nextText);
      const nextTime = masked.length === 5 ? parseTimeValue(masked) : "";
      setState((current) => ({
        time: nextTime === current.time ? current.time : nextTime,
        text: masked,
      }));
      if (nextTime !== time) onValueChange?.(nextTime);
    }

    function handleTogglePopover() {
      if (open) {
        setOpen(false);
        return;
      }
      timeSnapshotRef.current = state.time;
      openPopover();
    }

    function applyTime(nextTime: string, restoreFocus: boolean) {
      setState({ time: nextTime, text: nextTime });
      onValueChange?.(nextTime);
      if (restoreFocus) closePopover(true);
    }

    useEffect(() => {
      if (!open) return;
      const snapshot = timeSnapshotRef.current;
      const hour = snapshot.slice(0, 2);
      const minute = snapshot.slice(3, 5);
      for (const [list, valuePart] of [
        [hourListRef.current, hour],
        [minuteListRef.current, minute],
      ] as const) {
        if (!list || !valuePart) continue;
        const selected = list.querySelector<HTMLElement>(
          '[aria-pressed="true"]',
        );
        if (selected) {
          list.scrollTop = Math.max(
            0,
            selected.offsetTop -
              list.clientHeight / 2 +
              selected.offsetHeight / 2,
          );
        }
      }
    }, [open]);

    return (
      <div ref={anchorRef} className="relative w-full min-w-0 max-w-full">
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
        <input type="hidden" name={name} value={time} disabled={disabled} />
        <button
          ref={triggerRef}
          type="button"
          onClick={handleTogglePopover}
          disabled={disabled}
          aria-label={pickerLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? popoverId : undefined}
          className="absolute top-1/2 right-1 inline-flex size-9 shrink-0 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <Clock className="size-4" aria-hidden="true" />
        </button>
        {open
          ? createPortal(
              <div
                ref={popoverRef}
                id={popoverId}
                role="dialog"
                aria-label="Seletor de hora"
                tabIndex={-1}
                style={style}
                className="motion-fade max-h-[calc(100vh-1rem)] overflow-y-auto rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl outline-none"
              >
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="min-w-0">
                      <p className="mb-1.5 px-1 text-[11px] font-medium text-muted-foreground">
                        Hora
                      </p>
                      <div
                        ref={hourListRef}
                        className="max-h-56 space-y-0.5 overflow-y-auto rounded-lg border border-border bg-background p-1"
                      >
                        {HOUR_OPTIONS.map((hour) => {
                          const selected = selectedHour === hour;
                          return (
                            <button
                              key={hour}
                              type="button"
                              onClick={() =>
                                applyTime(
                                  `${hour}:${selectedMinute || "00"}`,
                                  false,
                                )
                              }
                              aria-pressed={selected}
                              className={cn(
                                "flex h-9 w-full items-center justify-center rounded-md text-sm tabular-nums transition-colors",
                                selected
                                  ? "bg-primary font-semibold text-primary-foreground"
                                  : "text-foreground hover:bg-secondary",
                              )}
                            >
                              {hour}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="mb-1.5 px-1 text-[11px] font-medium text-muted-foreground">
                        Minuto
                      </p>
                      <div
                        ref={minuteListRef}
                        className="max-h-56 space-y-0.5 overflow-y-auto rounded-lg border border-border bg-background p-1"
                      >
                        {MINUTE_OPTIONS.map((minute) => {
                          const selected = selectedMinute === minute;
                          return (
                            <button
                              key={minute}
                              type="button"
                              onClick={() =>
                                applyTime(
                                  `${selectedHour || pad2(new Date().getHours())}:${minute}`,
                                  true,
                                )
                              }
                              aria-pressed={selected}
                              className={cn(
                                "flex h-9 w-full items-center justify-center rounded-md text-sm tabular-nums transition-colors",
                                selected
                                  ? "bg-primary font-semibold text-primary-foreground"
                                  : "text-foreground hover:bg-secondary",
                              )}
                            >
                              {minute}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setState({ time: "", text: "" });
                        onValueChange?.("");
                        closePopover(true);
                      }}
                      className="min-h-9 rounded-lg px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTime(currentTime, true)}
                      className="min-h-9 rounded-lg bg-secondary px-3 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
                    >
                      Agora
                    </button>
                  </div>
                </div>
              </div>,
              document.body,
            )
          : null}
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
>(function Checkbox({ className, disabled, ...props }, ref) {
  return (
    <span
      className={cn(
        "relative inline-flex size-4 shrink-0 items-center justify-center",
        className,
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        disabled={disabled}
        className="peer sr-only"
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none flex size-4 items-center justify-center rounded border border-input bg-background text-transparent transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-hover:border-ring peer-focus-visible:ring-2 peer-focus-visible:ring-ring/40 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-50"
      >
        <Check className="size-3 stroke-[3]" />
      </span>
    </span>
  );
});

const COLOR_OPTIONS = [
  "#0f766e",
  "#1d4ed8",
  "#6d28d9",
  "#be185d",
  "#b91c1c",
  "#b45309",
  "#4d7c0f",
  "#475569",
  "#18181b",
  "#0ea5e9",
  "#d946ef",
  "#f97316",
];

export function normalizeHex(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : null;
}

type ColorFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
};

export const ColorField = forwardRef<HTMLInputElement, ColorFieldProps>(
  function ColorField(
    {
      id,
      name,
      value,
      defaultValue,
      onValueChange,
      disabled,
      className,
      "aria-label": ariaLabel = "Selecionar cor",
      ...props
    },
    ref,
  ) {
    const initialColor =
      normalizeHex(value ?? defaultValue) ?? COLOR_OPTIONS[0];
    const [color, setColor] = useState(initialColor);
    const [draft, setDraft] = useState(initialColor);
    const externalColor = value === undefined ? null : normalizeHex(value);
    const [lastExternalColor, setLastExternalColor] = useState(externalColor);
    if (externalColor !== null && externalColor !== lastExternalColor) {
      setLastExternalColor(externalColor);
      if (externalColor !== color) {
        setColor(externalColor);
        setDraft(externalColor);
      }
    }
    const {
      open,
      setOpen,
      style,
      anchorRef,
      triggerRef,
      popoverRef,
      popoverId,
      openPopover,
      closePopover,
    } = usePickerPopover(248, 190, disabled);

    function selectColor(nextColor: string) {
      const normalized = normalizeHex(nextColor) ?? COLOR_OPTIONS[0];
      setColor(normalized);
      setDraft(normalized);
      onValueChange?.(normalized);
      closePopover(true);
    }

    function handleHexChange(raw: string) {
      const prefixed = raw.startsWith("#") ? raw : `#${raw}`;
      const nextDraft = prefixed.slice(0, 7);
      setDraft(nextDraft);
      const normalized = normalizeHex(nextDraft);
      if (normalized) {
        setColor(normalized);
        onValueChange?.(normalized);
      }
    }

    return (
      <div
        ref={anchorRef}
        className="relative inline-flex shrink-0 items-center"
      >
        <button
          ref={triggerRef}
          id={id}
          type="button"
          onClick={() => (open ? setOpen(false) : openPopover())}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? popoverId : undefined}
          className={cn(
            "relative inline-flex h-11 w-16 max-w-full shrink-0 items-center justify-center rounded-lg border border-input bg-background p-1.5 text-muted-foreground transition-colors hover:border-ring hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <span
            className="size-full rounded-md border border-border"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
          <ChevronDown
            className="absolute right-1 bottom-1 size-3 rounded-full bg-popover text-foreground"
            aria-hidden="true"
          />
        </button>
        <input
          ref={ref}
          type="hidden"
          name={name}
          value={color}
          disabled={disabled}
          {...props}
        />
        {open
          ? createPortal(
              <div
                ref={popoverRef}
                id={popoverId}
                role="dialog"
                aria-label="Escolher cor"
                tabIndex={-1}
                style={style}
                className="motion-fade max-h-[calc(100vh-1rem)] overflow-y-auto rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl outline-none"
              >
                <div className="space-y-3">
                  <div className="grid grid-cols-6 gap-1.5">
                    {COLOR_OPTIONS.map((option) => {
                      const selected = option === color;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => selectColor(option)}
                          aria-label={`Cor ${option}`}
                          aria-pressed={selected}
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-full border border-border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            selected && "ring-2 ring-primary ring-offset-2",
                          )}
                          style={{ backgroundColor: option }}
                        >
                          {selected ? (
                            <Check
                              className="size-4 text-white drop-shadow"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor={`${popoverId}-hex`}
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Cor personalizada
                    </label>
                    <input
                      id={`${popoverId}-hex`}
                      value={draft}
                      onChange={(event) => handleHexChange(event.target.value)}
                      onBlur={() => setDraft(color)}
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={7}
                      aria-label="Cor em hexadecimal"
                      className={cn(
                        fieldClassName,
                        "h-9 px-3 font-mono text-xs uppercase",
                      )}
                    />
                  </div>
                </div>
              </div>,
              document.body,
            )
          : null}
      </div>
    );
  },
);

export const FileField = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(function FileField({ id, className, disabled, onChange, ...props }, ref) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [fileName, setFileName] = useState("");

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "flex min-h-11 w-full min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-xs transition-colors hover:border-ring has-focus-visible:ring-2 has-focus-visible:ring-ring/40",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <input
        ref={ref}
        id={inputId}
        type="file"
        disabled={disabled}
        onChange={(event) => {
          onChange?.(event);
          setFileName(event.currentTarget.files?.[0]?.name ?? "");
        }}
        className="sr-only"
        {...props}
      />
      <span
        className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 text-xs font-medium text-secondary-foreground"
        aria-hidden="true"
      >
        <Upload className="size-3.5" />
        Escolher ficheiro
      </span>
      <span className="min-w-0 flex-1 truncate text-muted-foreground">
        {fileName || "Nenhum ficheiro selecionado"}
      </span>
    </label>
  );
});
