"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  Bell,
  BarChart3,
  CircleHelp,
  Building2,
  ChevronUp,
  Crown,
  LogOut,
  Mail,
  Settings,
  Settings2,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  OrganizationSwitcher,
  type OrganizationSwitcherData,
} from "@/components/layout/organization-switcher";
import {
  mobileNavItemClass,
  mobileNavPillClass,
} from "@/components/layout/nav-styles";
import {
  MENU_ITEM_CLASS,
  MENU_POPUP_CLASS,
  MENU_SECTION_LABEL_CLASS,
} from "@/components/ui/menu-styles";
import { authClient } from "@/lib/auth/client";
import { signOutAndRedirect } from "@/lib/auth/sign-out-client";
import { TRANSITION_BASE, TRANSITION_FAST } from "@/lib/motion";
import { isRouteActive } from "@/lib/navigation/last-tab";
import { cn } from "@/lib/utils";
import { AvatarMotion } from "@/components/avatar/avatar-motion";
import type { AvatarConfig } from "@/lib/avatar/config";

type OverflowNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

interface UserMenuProps {
  variant: "sidebar" | "mobile";
  organizationData?: OrganizationSwitcherData;
  avatarConfig: AvatarConfig;
  overflowNavItems?: OverflowNavItem[];
}

export function UserMenu({
  variant,
  organizationData,
  avatarConfig,
  overflowNavItems = [],
}: UserMenuProps) {
  const pathname = usePathname();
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
    role === "admin" || organizationData?.role === "admin" || isMaster;
  const canAccessInvites = isAdmin || organizationData?.role === "leader";
  const showSwitcher = Boolean(
    organizationData &&
    (organizationData.organizations.length > 1 ||
      organizationData.role === "master"),
  );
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
    MENU_ITEM_CLASS,
    "justify-start text-foreground transition-colors",
    variant === "mobile" ? "min-h-12 gap-3 px-3" : "min-h-11 gap-2.5",
  );
  const sectionLabelClassName = `${MENU_SECTION_LABEL_CLASS.replace("pt-2.5 ", "")} mt-2`;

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
          className="fixed inset-0 z-30 bg-foreground/20 backdrop-blur-[2px]"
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
          style={
            variant === "mobile"
              ? {
                  maxHeight:
                    "calc(100dvh - 5rem - env(safe-area-inset-top) - env(safe-area-inset-bottom))",
                }
              : undefined
          }
          className={cn(
            MENU_POPUP_CLASS,
            "z-50 max-w-none min-w-0 overscroll-contain",
            variant === "sidebar"
              ? "absolute left-3 right-3 bottom-full mb-2 max-h-[min(80dvh,calc(100dvh-2rem))] origin-bottom"
              : "fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] max-h-[calc(100dvh-5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] origin-bottom rounded-2xl p-2",
          )}
        >
          {variant === "mobile" ? (
            <div className="mb-1.5 flex items-center gap-3 border-b border-border px-3 pt-2 pb-3">
              <AvatarMotion
                config={avatarConfig}
                name={displayName}
                size={40}
                decorative
                containerClassName="shrink-0"
                className="h-auto w-10 shrink-0"
              />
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
              <p className={cn(sectionLabelClassName, "pt-2")}>Organização</p>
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
                  Organização e módulos
                </Link>
              ) : null}
            </>
          ) : null}

          {variant === "mobile" && overflowNavItems.length > 0 ? (
            <>
              <p className={cn(sectionLabelClassName, "pt-2")}>Navegação</p>
              {overflowNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = isRouteActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch
                    role="menuitem"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      itemClassName,
                      isActive &&
                        "bg-accent font-semibold text-accent-foreground",
                    )}
                  >
                    <Icon
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                );
              })}
            </>
          ) : null}

          <p className={cn(sectionLabelClassName, "pt-2")}>Conta</p>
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
            <Bell className="size-4 text-muted-foreground" aria-hidden="true" />
            Notificações e dispositivos
          </Link>

          {canAccessInvites && !isAdmin ? (
            <>
              <p className={sectionLabelClassName}>Gestão</p>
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
                Convites e adesões
              </Link>
              <Link
                href="/admin/ajuda"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <CircleHelp
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Guia de administração
              </Link>
            </>
          ) : null}

          {isAdmin ? (
            <>
              <p className={sectionLabelClassName}>Administração</p>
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
                Convites e adesões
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
                Estatísticas da organização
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
                Configurações da organização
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
              <Link
                href="/admin/ajuda"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <CircleHelp
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Guia de administração
              </Link>
            </>
          ) : null}

          {isMaster ? (
            <>
              <p className={sectionLabelClassName}>Admin master</p>
              <Link
                href="/admin/master"
                prefetch
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <Crown className="size-4 text-primary" aria-hidden="true" />
                Painel do admin master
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
                Gerir todas as organizações
              </Link>
            </>
          ) : null}

          <p className={sectionLabelClassName}>Sessão</p>
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleSignOut()}
            disabled={pending}
            className={cn(
              MENU_ITEM_CLASS,
              "w-full justify-start text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50",
              variant === "mobile" ? "min-h-12 gap-3 px-3" : "min-h-11 gap-2.5",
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
          className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-sidebar-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AvatarMotion
            config={avatarConfig}
            name={displayName}
            size={34}
            decorative
            containerClassName="shrink-0"
            className="h-auto w-8.5 shrink-0"
          />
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
        className={cn(mobileNavItemClass, "w-full")}
      >
        <span
          className={cn(
            mobileNavPillClass,
            open
              ? "bg-accent text-accent-foreground shadow-sm"
              : "bg-transparent text-muted-foreground group-hover:bg-secondary/70 group-hover:text-foreground group-active:scale-95",
          )}
        >
          <AvatarMotion
            config={avatarConfig}
            name={displayName}
            size={32}
            decorative
            containerClassName="shrink-0"
            className={cn(
              "h-10 w-auto shrink-0 transition-transform duration-200",
              open && "scale-105",
            )}
          />
        </span>
      </button>
    </div>
  );
}
