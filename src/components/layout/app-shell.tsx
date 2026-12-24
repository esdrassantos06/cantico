"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {Bell, CalendarDays, CalendarRange, History, ListMusic, Music2} from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: CalendarDays },
  { href: "/repertorio", label: "Repertório", icon: Music2 },
  { href: "/eventos", label: "Eventos", icon: ListMusic },
  { href: "/agenda", label: "Agenda", icon: CalendarRange },
  { href: "/historico", label: "Histórico", icon: History },
] as const;

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-background text-foreground">
      <aside className="hidden md:flex md:w-56 md:flex-col md:fixed md:inset-y-0 border-r border-border bg-sidebar">
        <div className="h-16 px-5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span
              className="size-2 rounded-full bg-primary shrink-0"
              aria-hidden="true"
            />
            <span className="font-semibold tracking-tight text-base">
              Cântico
            </span>
          </Link>
          <ThemeToggle />
        </div>

        <nav className="flex-1 px-3 py-2 space-y-0.5" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors min-h-11",
                  isActive
                    ? "text-foreground font-semibold bg-secondary"
                    : "text-muted-foreground font-normal hover:text-foreground hover:bg-secondary/60",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/notificacoes"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors min-h-11",
              pathname === "/notificacoes"
                ? "text-foreground font-semibold bg-secondary"
                : "text-muted-foreground font-normal hover:text-foreground hover:bg-secondary/60",
            )}
          >
            <Bell className="size-4 shrink-0" aria-hidden="true" />
            <span>Notificações</span>
          </Link>
        </nav>

        <UserMenu variant="sidebar" />
      </aside>

      <div className="flex-1 flex flex-col md:pl-56 pb-20 md:pb-0">
        <header className="sticky top-0 z-30 h-14 px-5 flex items-center justify-between bg-background/95 backdrop-blur-sm md:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span
              className="size-2 rounded-full bg-primary shrink-0"
              aria-hidden="true"
            />
            <span className="font-semibold tracking-tight text-[15px]">
              Cântico
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/notificacoes"
              aria-label="Notificações e instalação do aplicativo"
              className={cn(
                "inline-flex items-center justify-center size-11 rounded-lg transition-colors",
                pathname === "/notificacoes"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Bell className="size-5" aria-hidden="true" />
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 w-full max-w-2xl mx-auto px-5 py-4 md:px-10 md:py-10">
          {children}
        </main>
      </div>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
        aria-label="Navegação móvel"
      >
        <div className="grid grid-cols-6 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[10px] min-h-11 transition-colors",
                  isActive
                    ? "text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <UserMenu variant="mobile" />
        </div>
      </nav>
    </div>
  );
}
