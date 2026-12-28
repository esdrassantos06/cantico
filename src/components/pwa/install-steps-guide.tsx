"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { InstallStepArt } from "@/components/pwa/install-step-art";
import type { InstallStep } from "@/lib/pwa/install-tutorial";
import { TRANSITION_BASE, TRANSITION_FAST } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function InstallStepsGuide({ steps }: { steps: InstallStep[] }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [done, setDone] = useState(false);
  const prefersReduced = Boolean(useReducedMotion());
  const total = steps.length;
  const step = steps[Math.min(stepIndex, Math.max(total - 1, 0))];

  if (!step) return null;

  if (done) {
    return (
      <div className="space-y-3">
        <p className="text-sm font-medium text-primary">
          Instruções concluídas.
        </p>
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setStepIndex(0);
          }}
          className="btn btn-secondary btn-sm"
        >
          Rever instruções
        </button>
      </div>
    );
  }

  const isLast = stepIndex >= total - 1;
  const stepTransition = prefersReduced ? TRANSITION_FAST : TRANSITION_BASE;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="section-title">Instalar app no telemóvel</h3>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          Passo {stepIndex + 1} de {total}
        </span>
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }).map((_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              index <= stepIndex ? "bg-primary" : "bg-secondary",
            )}
          />
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step.id}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={
            prefersReduced
              ? { opacity: 0 }
              : { opacity: 0, x: -12, transition: TRANSITION_FAST }
          }
          transition={stepTransition}
          className="space-y-4"
        >
          <div className="relative h-44 overflow-hidden rounded-2xl border border-border/60 bg-secondary/40">
            <InstallStepArt stepId={step.id} />
          </div>
          <div aria-live="polite" className="space-y-1.5">
            <h4 className="text-lg leading-tight font-semibold tracking-[-0.02em] text-balance">
              {step.title}
            </h4>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {step.description}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="flex flex-wrap items-center gap-2">
        {stepIndex > 0 ? (
          <button
            type="button"
            onClick={() => setStepIndex((current) => Math.max(current - 1, 0))}
            className="btn btn-secondary btn-sm"
          >
            Anterior
          </button>
        ) : null}
        {!isLast ? (
          <button
            type="button"
            onClick={() =>
              setStepIndex((current) => Math.min(current + 1, total - 1))
            }
            className="btn btn-primary btn-sm"
          >
            Próximo
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setDone(true)}
            className="btn btn-primary btn-sm"
          >
            Concluir
          </button>
        )}
      </div>
    </div>
  );
}
