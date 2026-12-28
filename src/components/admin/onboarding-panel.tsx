"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, Circle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { completeOnboardingAction } from "@/app/admin/configuracoes/actions";
import { OnboardingActions } from "@/components/admin/onboarding-actions";
import { cn } from "@/lib/utils";

type OnboardingStep = {
  label: string;
  description: string;
  href: string;
  done: boolean;
  optional?: boolean;
};

type Phase = "expanded" | "collapsing" | "collapsed";

export function OnboardingPanel({
  organizationId,
  organizationName,
  steps,
  doneSteps,
  completed,
  shouldAutoComplete,
}: {
  organizationId: string;
  organizationName: string;
  steps: OnboardingStep[];
  doneSteps: number;
  completed: boolean;
  shouldAutoComplete: boolean;
}) {
  const prefersReduced = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<Phase>("expanded");
  const storageKey = `cantico-onboarding-concluida:${organizationId}`;

  useEffect(() => {
    let stored = false;
    try {
      stored = localStorage.getItem(storageKey) === "1";
    } catch {
      stored = false;
    }
    const eligible = completed || shouldAutoComplete;
    if (!eligible) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // Armazenamento indisponível.
      }
      return;
    }

    function completeIfNeeded() {
      if (!shouldAutoComplete) return;
      void completeOnboardingAction().then((result) => {
        if ("error" in result && result.error) {
          toast.error(result.error);
        }
      });
    }

    if (stored) {
      const instantTimer = window.setTimeout(() => setPhase("collapsed"), 0);
      return () => window.clearTimeout(instantTimer);
    }

    if (prefersReduced) {
      try {
        localStorage.setItem(storageKey, "1");
      } catch {
        // Armazenamento indisponível.
      }
      const instantTimer = window.setTimeout(() => {
        setPhase("collapsed");
        completeIfNeeded();
      }, 0);
      return () => window.clearTimeout(instantTimer);
    }

    const collapseTimer = window.setTimeout(() => setPhase("collapsing"), 520);
    const doneTimer = window.setTimeout(() => {
      try {
        localStorage.setItem(storageKey, "1");
      } catch {
        // Armazenamento indisponível.
      }
      setPhase("collapsed");
      completeIfNeeded();
    }, 1100);
    return () => {
      window.clearTimeout(collapseTimer);
      window.clearTimeout(doneTimer);
    };
  }, [completed, prefersReduced, shouldAutoComplete, storageKey]);

  const autoEligible = completed || shouldAutoComplete;
  const collapsed = phase === "collapsed" && autoEligible;
  const collapsing = phase === "collapsing" && autoEligible;
  const spring = {
    type: "spring" as const,
    stiffness: 250,
    damping: 28,
    mass: 0.9,
  };

  return (
    <motion.section
      aria-label="Configuração inicial"
      layout
      transition={spring}
      className={cn(
        "surface overflow-hidden",
        collapsed ? "p-4 sm:p-5" : "p-5 sm:p-6",
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        {collapsed ? (
          <motion.div
            key="collapsed"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                {!prefersReduced ? (
                  <motion.span
                    aria-hidden="true"
                    initial={{ scale: 0.7, opacity: 0.55 }}
                    animate={{ scale: 1.75, opacity: 0 }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    className="absolute inset-0 rounded-full border border-primary/50"
                  />
                ) : null}
                <motion.span
                  initial={prefersReduced ? false : { scale: 0.5, rotate: -25 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={spring}
                  className="inline-flex"
                >
                  <CheckCircle2 className="size-5" aria-hidden="true" />
                </motion.span>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  Configuração inicial concluída
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {doneSteps} de {steps.length} passos · {organizationName}
                  {shouldAutoComplete ? " · concluída automaticamente" : ""}
                </p>
              </div>
            </div>
            <OnboardingActions completed />
          </motion.div>
        ) : (
          <motion.div
            key="expanded"
            initial={false}
            animate={
              collapsing
                ? { opacity: 0, y: -10, scale: 0.985, filter: "blur(2px)" }
                : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
            }
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="section-title">Configuração inicial</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {doneSteps} de {steps.length} passos concluídos
                  {completed ? " · configuração marcada como concluída" : ""}
                </p>
              </div>
              <OnboardingActions completed={completed} />
            </div>
            <motion.ol
              className="grid gap-2 sm:grid-cols-2"
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: {
                  transition: {
                    staggerChildren: shouldAutoComplete ? 0.075 : 0,
                  },
                },
              }}
            >
              {steps.map((step) => {
                const Icon = step.done ? CheckCircle2 : Circle;
                return (
                  <motion.li
                    key={step.label}
                    variants={{
                      hidden: { opacity: 0.55, scale: 0.985 },
                      show: {
                        opacity: 1,
                        scale: 1,
                        transition: {
                          duration: 0.32,
                          ease: [0.16, 1, 0.3, 1],
                        },
                      },
                    }}
                  >
                    <Link
                      href={step.href}
                      prefetch
                      className="flex items-start gap-3 rounded-xl border border-border bg-card px-3.5 py-3 transition-colors hover:bg-secondary/50"
                    >
                      {step.done ? (
                        <motion.span
                          className="mt-0.5 shrink-0"
                          variants={{
                            hidden: { scale: 0.6 },
                            show: {
                              scale: 1,
                              transition: {
                                type: "spring",
                                stiffness: 420,
                                damping: 16,
                              },
                            },
                          }}
                        >
                          <CheckCircle2
                            className="size-4 text-primary"
                            aria-hidden="true"
                          />
                        </motion.span>
                      ) : (
                        <Icon
                          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium">{step.label}</p>
                          {step.optional ? (
                            <span className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                              opcional
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {step.description}
                        </p>
                      </div>
                    </Link>
                  </motion.li>
                );
              })}
            </motion.ol>
            {shouldAutoComplete ? (
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Sparkles
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                Todos os passos estão concluídos. A configuração fecha
                automaticamente.
              </p>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
      <p role="status" aria-live="polite" className="sr-only">
        {collapsed
          ? `Configuração inicial concluída com ${doneSteps} de ${steps.length} passos.`
          : ""}
      </p>
    </motion.section>
  );
}
