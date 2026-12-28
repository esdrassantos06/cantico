"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  Bell,
  BarChart3,
  Building2,
  ChevronUp,
  Crown,
  LogOut,
  Mail,
  Settings,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  OrganizationSwitcher,
  type OrganizationSwitcherData,
} from "@/components/layout/organization-switcher";
import { authClient } from "@/lib/auth/client";
import { signOutAndRedirect } from "@/lib/auth/sign-out-client";
import { TRANSITION_BASE, TRANSITION_FAST } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  variant: "sidebar" | "mobile";
  organizationData?: OrganizationSwitcherData;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

export function UserMenu({ variant, organizationData }: UserMenuProps) {
  const { data } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const displayName = data?.user?.name ?? "Conta";
  const email = data?.user?.email;
  const role = (data?.user as { role?: string } | undefined)?.role;
  const isMaster = organizationData?.role === "master";
  const isAdmin =
    role === "admin" ||
    organizationData?.role === "admin" ||
    isMaster;
  const showSwitcher = Boolean(
    organizationData &&
      (organizationData.organizations.length > 1 ||
        organizationData.role === "master"),
  );
  const initials = getInitials(displayName);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: MouseEvent | TouchEvent) {
      const target = event.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("touchstart", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("touchstart", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const firstItem = menuRef.current?.querySelector<HTMLElement>(
      '[role="menuitem"]:not(:disabled)',
    );
    firstItem?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || variant !== "mobile") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, variant]);

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? [],
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex = 0;
    if (event.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex =
        currentIndex < 0
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }
    items[nextIndex]?.focus();
  }

  async function handleSignOut() {
    setPending(true);
    try {
      await signOutAndRedirect();
    } catch {
      toast.error("Não foi possível sair. Tente novamente.");
      setPending(false);
    }
  }

  const itemClassName = cn(
    "menu-item flex items-center px-3 text-sm transition-colors",
    variant === "mobile"
      ? "min-h-12 gap-3 rounded-xl active:bg-secondary hover:bg-secondary"
      : "min-h-11 gap-2.5 rounded-lg hover:bg-secondary",
  );

  const menuContent = (
    <AnimatePresence>
      {open && variant === "mobile" ? (
        <motion.div
          key="account-backdrop"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: TRANSITION_FAST }}
          transition={TRANSITION_BASE}
          className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        />
      ) : null}
      {open ? (
        <motion.div
          key="account-menu"
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Menu da conta"
          onKeyDown={handleMenuKeyDown}
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{
            opacity: 0,
            y: 6,
            scale: 0.97,
            transition: TRANSITION_FAST,
          }}
          transition={TRANSITION_BASE}
          className={cn(
            "z-50 border border-border bg-popover text-popover-foreground shadow-lg",
            variant === "sidebar"
              ? "absolute left-3 right-3 bottom-full mb-2 max-h-[min(80dvh,calc(100dvh-2rem))] origin-bottom overflow-y-auto rounded-xl p-1.5"
              : "fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] max-h-[calc(100dvh-5rem)] origin-bottom overflow-y-auto rounded-2xl p-2 shadow-xl",
          )}
        >
          {variant === "mobile" ? (
            <div className="mb-1.5 flex items-center gap-3 border-b border-border px-3 pt-2 pb-3">
              <span
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                aria-hidden="true"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{displayName}</p>
                {email ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {email}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {showSwitcher || isAdmin ? (
            <>
              <p className="px-3 pt-2 pb-1 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                Organização
              </p>
              {showSwitcher ? (
                <OrganizationSwitcher
                  className="mx-1 mb-1.5"
                  initialData={organizationData}
                />
              ) : null}
              {isAdmin && !isMaster ? (
                <Link
                  href="/admin/organizacoes"
                  prefetch
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={itemClassName}
                >
                  <Building2
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  Organizações e módulos
                </Link>
              ) : null}
            </>
          ) : null}

          <p className="px-3 pt-2 pb-1 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Conta
          </p>
          <Link
            href="/perfil"
            prefetch
            role="menuitem"
            onClick={() => setOpen(false)}
            className={itemClassName}
          >
            <Settings
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            Perfil e preferências
          </Link>
          <Link
            href="/notificacoes"
            prefetch
            role="menuitem"
            onClick={() => setOpen(false)}
            className={itemClassName}
          >
            <Bell
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            Notificações e dispositivos
          </Link>

          {isAdmin ? (
            <>
              <p className="px-3 pt-2.5 pb-1 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                Administração
              </p>
              <Link
                href="/admin/membros"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <Users
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Membros e suborganizações
              </Link>
              <Link
                href="/admin/convites"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <Mail
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Convites por email
              </Link>
              <Link
                href="/admin/estatisticas"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <BarChart3
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Estatísticas
              </Link>
              <Link
                href="/admin/configuracoes"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <Settings2
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Configurações
              </Link>
              <Link
                href="/admin/auditoria"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <ShieldCheck
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Registo de auditoria
              </Link>
            </>
          ) : null}

          {isMaster ? (
            <>
              <p className="px-3 pt-2.5 pb-1 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                Admin master
              </p>
              <Link
                href="/admin/master"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <Crown
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Painel master
              </Link>
              <Link
                href="/admin/organizacoes"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <Building2
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Todas as organizações e módulos
              </Link>
            </>
          ) : null}

          <p className="px-3 pt-2.5 pb-1 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Sessão
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleSignOut()}
            disabled={pending}
            className={cn(
              "menu-item flex w-full items-center px-3 text-sm text-destructive transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              variant === "mobile"
                ? "min-h-12 gap-3 rounded-xl active:bg-destructive/15 hover:bg-destructive/10"
                : "min-h-11 gap-2.5 rounded-lg hover:bg-destructive/10",
            )}
          >
            <LogOut className="size-4" aria-hidden="true" />
            {pending ? "A sair..." : "Sair"}
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  const menu =
    variant === "mobile" && typeof document !== "undefined"
      ? createPortal(menuContent, document.body)
      : menuContent;

  if (variant === "sidebar") {
    return (
      <div
        ref={containerRef}
        className="relative border-t border-sidebar-border px-3 py-3"
      >
        {menu}
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          className="w-full flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
            aria-hidden="true"
          >
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {displayName}
            </span>
            {email ? (
              <span className="block truncate text-xs text-muted-foreground">
                {email}
              </span>
            ) : null}
          </span>
          <ChevronUp
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              !open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex h-full flex-col items-center justify-center px-1"
    >
      {menu}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Conta de ${displayName}`}
        className={cn(
          "flex h-full w-full items-center justify-center text-[10px] transition-colors active:scale-95",
          open
            ? "font-semibold text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "flex h-12 w-[calc(100%-0.5rem)] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-[background-color,color,box-shadow] duration-200",
            open
              ? "bg-accent text-accent-foreground shadow-sm"
              : "bg-transparent",
          )}
        >
          <span
            className={cn(
              "inline-flex size-6 items-center justify-center rounded-full text-[9px] font-semibold transition-colors duration-200",
              open
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground",
            )}
            aria-hidden="true"
          >
            {initials}
          </span>
          <span className="max-w-full truncate leading-none">
            {displayName}
          </span>
        </span>
      </button>
    </div>
  );
}
