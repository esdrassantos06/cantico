"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Bell,
  CalendarClock,
  CalendarPlus,
  CalendarRange,
  ListMusic,
  Music2,
} from "lucide-react";
import type { OrganizationModule } from "@/lib/organizations/modules";

const QUICK_ACTIONS: {
  href: string;
  label: string;
  icon: typeof Music2;
  module: OrganizationModule;
  manageOnly?: boolean;
}[] = [
  {
    href: "/repertorio",
    label: "Repertório",
    icon: Music2,
    module: "repertoire",
  },
  { href: "/eventos", label: "Eventos", icon: ListMusic, module: "events" },
  {
    href: "/eventos/novo",
    label: "Novo evento",
    icon: CalendarPlus,
    module: "events",
    manageOnly: true,
  },
  {
    href: "/ensaios",
    label: "Ensaios",
    icon: CalendarClock,
    module: "rehearsals",
  },
  { href: "/agenda", label: "Agenda", icon: CalendarRange, module: "agenda" },
  {
    href: "/notificacoes",
    label: "Notificações",
    icon: Bell,
    module: "notifications",
  },
];

export function HomeQuickActions({
  modules,
  canManage,
  includeRehearsals = true,
  heading = "Ações rápidas",
}: {
  modules: OrganizationModule[];
  canManage: boolean;
  includeRehearsals?: boolean;
  heading?: string;
}) {
  const actions = QUICK_ACTIONS.filter(
    (action) =>
      modules.includes(action.module) &&
      (!action.manageOnly || canManage) &&
      (includeRehearsals || action.module !== "rehearsals"),
  );
  if (actions.length === 0) return null;

  return (
    <nav aria-label={heading} className="space-y-2">
      <p className="meta-label flex items-center gap-1.5">
        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
        {heading}
      </p>
      <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pt-1.5 pb-2">
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <motion.div
              key={`${action.href}-${action.label}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.04 * index,
                duration: 0.32,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="shrink-0 snap-start"
            >
              <Link
                href={action.href}
                prefetch
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-[border-color,background-color,transform] hover:-translate-y-0.5 hover:border-ring/50 hover:bg-secondary active:translate-y-0"
              >
                <Icon className="size-3.5 text-primary" aria-hidden="true" />
                {action.label}
              </Link>
            </motion.div>
          );
        })}
      </div>
    </nav>
  );
}
