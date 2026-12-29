"use client";

import { useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  Heading2,
  Heading3,
  List,
  Pilcrow,
  Plus,
  Quote,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import {
  MEETING_SUMMARY_BLOCK_LABELS,
  MEETING_SUMMARY_BLOCK_TYPES,
  type MeetingSummaryBlock,
  type MeetingSummaryBlockType,
} from "@/lib/events/policy";
import { cn } from "@/lib/utils";

const BLOCK_ICONS: Record<MeetingSummaryBlockType, LucideIcon> = {
  heading: Heading2,
  subheading: Heading3,
  paragraph: Pilcrow,
  quote: Quote,
  list: List,
};

const BLOCK_PLACEHOLDERS: Record<MeetingSummaryBlockType, string> = {
  heading: "Título da secção",
  subheading: "Subtítulo",
  paragraph: "Escreve um parágrafo...",
  quote: "Uma citação ou decisão importante...",
  list: "Um item por linha",
};

const BLOCK_INPUT_CLASSES: Record<MeetingSummaryBlockType, string> = {
  heading:
    "text-xl font-semibold tracking-[-0.02em] placeholder:text-muted-foreground/60",
  subheading: "text-base font-semibold placeholder:text-muted-foreground/60",
  paragraph: "min-h-24 text-sm leading-relaxed",
  quote: "min-h-20 text-sm leading-relaxed italic",
  list: "min-h-24 text-sm leading-relaxed",
};

const BLOCK_FIELD_CLASSES =
  "block w-full min-w-0 resize-y border-0 bg-transparent p-0 text-foreground placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

interface MeetingSummaryEditorProps {
  id: string;
  value: MeetingSummaryBlock[];
  onChange: (value: MeetingSummaryBlock[]) => void;
  disabled?: boolean;
  error?: string;
}

export function MeetingSummaryEditor({
  id,
  value,
  onChange,
  disabled = false,
  error,
}: MeetingSummaryEditorProps) {
  const listRef = useRef<HTMLDivElement>(null);

  function addBlock(type: MeetingSummaryBlockType) {
    if (disabled || value.length >= 40) return;
    const nextIndex = value.length;
    onChange([...value, { type, text: "" }]);
    requestAnimationFrame(() => {
      const fields = listRef.current?.querySelectorAll<HTMLElement>(
        "[data-summary-block-input]",
      );
      fields?.[nextIndex]?.focus();
    });
  }

  function updateBlock(index: number, text: string) {
    onChange(
      value.map((block, currentIndex) =>
        currentIndex === index ? { ...block, text } : block,
      ),
    );
  }

  function removeBlock(index: number) {
    onChange(value.filter((_, currentIndex) => currentIndex !== index));
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div id={id} className="space-y-3">
      <div className="space-y-1">
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <p className="min-w-0 text-sm font-medium text-foreground">
            Sumário da reunião (opcional)
          </p>
          {error ? (
            <p
              role="alert"
              className="motion-fade min-w-0 text-right text-[11px] leading-4 font-medium text-destructive"
            >
              {error}
            </p>
          ) : null}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Escreve como uma página: junta títulos, parágrafos, citações e listas.
          Quando guardares um sumário novo, todos os membros recebem uma
          notificação.
        </p>
      </div>

      {value.length > 0 ? (
        <div ref={listRef} className="space-y-3">
          {value.map((block, index) => {
            const Icon = BLOCK_ICONS[block.type];
            const multiline =
              block.type === "paragraph" ||
              block.type === "quote" ||
              block.type === "list";
            const fieldId = `${id}-${index}`;
            return (
              <div
                key={index}
                className="rounded-xl border border-border/70 bg-background/40 p-3 transition-[border-color,box-shadow,background-color] focus-within:border-ring focus-within:bg-background focus-within:ring-2 focus-within:ring-ring/30"
              >
                <div className="mb-2 flex min-h-11 items-center justify-between gap-2">
                  <label
                    htmlFor={fieldId}
                    className="inline-flex min-w-0 items-center gap-1.5 px-1 text-[11px] font-medium text-muted-foreground"
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {MEETING_SUMMARY_BLOCK_LABELS[block.type]}
                    </span>
                  </label>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveBlock(index, -1)}
                      disabled={disabled || index === 0}
                      aria-label={`Mover bloco ${MEETING_SUMMARY_BLOCK_LABELS[block.type].toLowerCase()} para cima`}
                      className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBlock(index, 1)}
                      disabled={disabled || index === value.length - 1}
                      aria-label={`Mover bloco ${MEETING_SUMMARY_BLOCK_LABELS[block.type].toLowerCase()} para baixo`}
                      className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(index)}
                      disabled={disabled}
                      aria-label={`Remover bloco ${MEETING_SUMMARY_BLOCK_LABELS[block.type].toLowerCase()}`}
                      className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-40"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {multiline ? (
                  <textarea
                    id={fieldId}
                    data-summary-block-input
                    value={block.text}
                    onChange={(event) => updateBlock(index, event.target.value)}
                    disabled={disabled}
                    rows={
                      block.type === "list" ? 4 : block.type === "quote" ? 3 : 4
                    }
                    maxLength={4000}
                    placeholder={BLOCK_PLACEHOLDERS[block.type]}
                    className={cn(
                      BLOCK_FIELD_CLASSES,
                      BLOCK_INPUT_CLASSES[block.type],
                    )}
                  />
                ) : (
                  <input
                    id={fieldId}
                    data-summary-block-input
                    value={block.text}
                    onChange={(event) => updateBlock(index, event.target.value)}
                    disabled={disabled}
                    maxLength={4000}
                    placeholder={BLOCK_PLACEHOLDERS[block.type]}
                    className={cn(
                      BLOCK_FIELD_CLASSES,
                      BLOCK_INPUT_CLASSES[block.type],
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs leading-relaxed text-muted-foreground">
          Ainda sem conteúdo. Começa por um título ou um parágrafo.
        </p>
      )}

      <div className="space-y-2 rounded-xl border border-border/70 p-3">
        <p className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-muted-foreground">
          <Plus className="size-3.5" aria-hidden="true" />
          Adicionar bloco
        </p>
        <div className="flex flex-wrap gap-2">
          {MEETING_SUMMARY_BLOCK_TYPES.map((type) => {
            const Icon = BLOCK_ICONS[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => addBlock(type)}
                disabled={disabled || value.length >= 40}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:border-ring hover:bg-secondary disabled:pointer-events-none disabled:opacity-50"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {MEETING_SUMMARY_BLOCK_LABELS[type]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
