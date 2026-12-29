"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Mail,
  Music2,
  Settings2,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  hasIgnoredFirstSteps,
  ignoreFirstSteps,
  type HomeFirstStep,
  type HomeFirstStepIcon,
} from "@/lib/home/first-steps";
import {
  isInstallTourClosedInSession,
  shouldWaitForInstallTour,
  subscribeInstallTourClosed,
} from "@/lib/pwa/install-tour-session";
import { readInstallProbe } from "@/lib/pwa/install-tutorial";

const STEP_ICONS: Record<HomeFirstStepIcon, typeof Settings2> = {
  settings: Settings2,
  avatar: UserRound,
  members: Users,
  invites: Mail,
  repertoire: Music2,
  events: CalendarDays,
  agenda: CalendarDays,
  notifications: Bell,
};

export function HomeFirstSteps({
  userId,
  steps,
}: {
  userId: string;
  steps: HomeFirstStep[];
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (steps.length === 0) return;
    const show = () => setVisible(true);
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
    } catch {
      storage = null;
    }
    if (storage && hasIgnoredFirstSteps(storage, userId)) return;

    const probe = readInstallProbe();
    if (shouldWaitForInstallTour(probe, isInstallTourClosedInSession())) {
      return subscribeInstallTourClosed(show);
    }

    const timer = window.setTimeout(show, 0);
    return () => window.clearTimeout(timer);
  }, [steps.length, userId]);

  function dismiss() {
    try {
      ignoreFirstSteps(window.localStorage, userId);
    } catch {
      // Armazenamento indisponível.
    }
    setVisible(false);
  }

  if (!visible || steps.length === 0) return null;

  return (
    <section
      aria-label="Primeiros passos"
      className="surface space-y-4 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="section-title flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            Primeiros passos
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Um guia rápido para começar a usar o Cântico.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="btn btn-secondary btn-sm shrink-0"
        >
          <X className="size-3.5" aria-hidden="true" />
          Ignorar
        </button>
      </div>

      <ol className="grid auto-rows-fr gap-2 sm:grid-cols-2">
        {steps.map((step, index) => {
          const Icon = STEP_ICONS[step.icon];
          return (
            <li key={step.id} className="h-full">
              <Link
                href={step.href}
                prefetch
                className="flex h-full min-h-24 items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 transition-colors hover:border-ring/50 hover:bg-secondary/50"
              >
                <span
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-xs font-semibold text-accent-foreground tabular-nums"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Icon
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {step.label}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                    {step.description}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
