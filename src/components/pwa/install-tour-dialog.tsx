"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy, X } from "lucide-react";
import { toast } from "sonner";
import { InstallStepArt } from "@/components/pwa/install-step-art";
import {
  getInstallTourSteps,
  type InstallContext,
} from "@/lib/pwa/install-tutorial";
import { SPRING_SNAPPY, TRANSITION_BASE, TRANSITION_FAST } from "@/lib/motion";
import { cn } from "@/lib/utils";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function ProgressSegments({
  total,
  current,
}: {
  total: number;
  current: number;
}) {
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {Array.from({ length: total }).map((_, index) => (
        <span
          key={index}
          className={cn(
            "h-1 flex-1 rounded-full transition-colors duration-300",
            index <= current ? "bg-primary" : "bg-secondary",
          )}
        />
      ))}
    </div>
  );
}

function CopyAddressButton({ browser }: { browser: "Safari" | "Chrome" }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Endereço copiado.");
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
      toast.error("Não foi possível copiar o endereço.");
    }
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="btn btn-secondary btn-sm"
      >
        {copied ? (
          <Check className="size-3.5" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
        {copied ? "Endereço copiado" : "Copiar endereço"}
      </button>
      <p role="status" className="text-xs text-muted-foreground">
        {copied ? `Cole o endereço na barra do ${browser}.` : ""}
      </p>
    </div>
  );
}

export function InstallTourDialog({
  context,
  onCloseAction,
}: {
  context: InstallContext;
  onCloseAction: () => void;
}) {
  const steps = useMemo(() => getInstallTourSteps(context), [context]);
  const [stepIndex, setStepIndex] = useState(0);
  const titleId = useId();
  const descriptionId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const prefersReduced = Boolean(useReducedMotion());

  const total = steps.length;
  const step = steps[Math.min(stepIndex, Math.max(total - 1, 0))];
  const isLast = stepIndex >= total - 1;

  useEffect(() => {
    previouslyFocused.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sheetRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseAction();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        sheetRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ??
          [],
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, [onCloseAction]);

  if (!step) return null;

  function handlePrimary() {
    if (isLast) {
      onCloseAction();
      return;
    }
    setStepIndex((current) => Math.min(current + 1, total - 1));
  }

  const stepTransition = prefersReduced ? TRANSITION_FAST : TRANSITION_BASE;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: TRANSITION_FAST }}
        transition={TRANSITION_BASE}
        className="absolute inset-0 bg-foreground/40"
        onClick={onCloseAction}
      />
      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        initial={{ y: 56, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0, transition: TRANSITION_FAST }}
        transition={SPRING_SNAPPY}
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto rounded-t-[28px] border border-b-0 border-border bg-card px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-card-foreground shadow-2xl outline-none"
      >
        <div
          className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            Passo {stepIndex + 1} de {total}
          </span>
          <button
            type="button"
            onClick={onCloseAction}
            aria-label="Fechar tutorial"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-1">
          <ProgressSegments total={total} current={stepIndex} />
        </div>

        <div className="mt-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step.id}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: -14, transition: TRANSITION_FAST }
              }
              transition={stepTransition}
              className="space-y-4"
            >
              <div className="relative h-44 overflow-hidden rounded-2xl border border-border/60 bg-secondary/40">
                <InstallStepArt stepId={step.id} />
              </div>
              <div aria-live="polite" className="space-y-2">
                <h2
                  id={titleId}
                  className="text-xl leading-tight font-semibold tracking-[-0.02em] text-balance"
                >
                  {step.title}
                </h2>
                <p
                  id={descriptionId}
                  className="text-sm leading-relaxed text-muted-foreground"
                >
                  {step.description}
                </p>
              </div>
              {step.id === "ios-open-safari" ? (
                <CopyAddressButton browser="Safari" />
              ) : step.id === "android-open-chrome" ? (
                <CopyAddressButton browser="Chrome" />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={() =>
                setStepIndex((current) => Math.max(current - 1, 0))
              }
              className="btn btn-secondary"
            >
              Voltar
            </button>
          ) : null}
          <button
            type="button"
            onClick={handlePrimary}
            className="btn btn-primary flex-1"
          >
            {isLast ? "Concluir" : "Continuar"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
