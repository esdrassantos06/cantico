"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CircleHelp,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Crown,
  History,
  ListMusic,
  UsersRound,
  Mail,
  Music2,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { syncFaviconInDocument } from "@/lib/brand/favicon";
import { syncBrandMetadataInDocument } from "@/lib/brand/metadata";
import { PageTransition } from "@/components/motion/page-transition";
import { PwaInstallTour } from "@/components/pwa/pwa-install-tour";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { OfflineStatus } from "@/components/offline/offline-status";
import { OfflineSync } from "@/components/offline/offline-sync";
import { PresenceHeartbeat } from "@/components/layout/presence-heartbeat";
import {
  OrganizationSwitcher,
  type OrganizationSwitcherData,
} from "@/components/layout/organization-switcher";
import { UserMenu } from "@/components/layout/user-menu";
import {
  activeTabHref,
  isRouteActive,
  isStandaloneApp,
  readLastTab,
  resolveLaunchHref,
  saveLastTab,
} from "@/lib/navigation/last-tab";
import type { OrganizationModule } from "@/lib/organizations/modules";
import { canShowOrganizationAdminNav } from "@/lib/navigation/organization-admin";
import {
  isWorshipMinistry,
  type MinistryType,
} from "@/lib/organizations/ministry";
import {
  mobileNavItemClass,
  mobileNavLabelClass,
  mobileNavPillClass,
} from "@/components/layout/nav-styles";
import { splitMobileNav } from "@/lib/navigation/mobile-nav";
import { cn } from "@/lib/utils";
import type { AvatarConfig } from "@/lib/avatar/config";
import { logoInvertClass, type LogoInvertTheme } from "@/lib/brand/logo-invert";

type NavItem = {
  href: string;
  label: string;
  icon: typeof CalendarDays;
  module?: OrganizationModule;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Início", icon: CalendarDays, module: "home" },
  {
    href: "/repertorio",
    label: "Repertório",
    icon: Music2,
    module: "repertoire",
  },
  { href: "/eventos", label: "Eventos", icon: ListMusic, module: "events" },
  {
    href: "/ensaios",
    label: "Ensaios",
    icon: CalendarClock,
    module: "rehearsals",
  },
  { href: "/agenda", label: "Agenda", icon: CalendarRange, module: "agenda" },
  { href: "/historico", label: "Histórico", icon: History, module: "history" },
  { href: "/membros", label: "Membros", icon: UsersRound },
];

const SIDEBAR_ITEMS: NavItem[] = [
  ...NAV_ITEMS,
  {
    href: "/notificacoes",
    label: "Notificações",
    icon: Bell,
    module: "notifications",
  },
];

const ADMIN_NAV_ITEMS: {
  href: string;
  label: string;
  icon: typeof CalendarDays;
}[] = [
  { href: "/admin/membros", label: "Membros e suborganizações", icon: Users },
  { href: "/admin/convites", label: "Convites e adesões", icon: Mail },
  { href: "/admin/estatisticas", label: "Estatísticas", icon: BarChart3 },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings2 },
  {
    href: "/admin/auditoria",
    label: "Registo de auditoria",
    icon: ShieldCheck,
  },
  { href: "/admin/ajuda", label: "Guia de administração", icon: CircleHelp },
];

let launchChecked = false;
let restoreHrefPending: string | null = null;

function useActivePathname() {
  const routerPathname = usePathname();
  const [trackedPathname, setTrackedPathname] = useState(routerPathname);
  const [resumedPathname, setResumedPathname] = useState<string | null>(null);

  if (trackedPathname !== routerPathname) {
    setTrackedPathname(routerPathname);
    setResumedPathname(null);
  }

  useEffect(() => {
    const syncFromLocation = () => setResumedPathname(window.location.pathname);
    syncFromLocation();
    window.addEventListener("pageshow", syncFromLocation);
    window.addEventListener("popstate", syncFromLocation);
    document.addEventListener("visibilitychange", syncFromLocation);
    return () => {
      window.removeEventListener("pageshow", syncFromLocation);
      window.removeEventListener("popstate", syncFromLocation);
      document.removeEventListener("visibilitychange", syncFromLocation);
    };
  }, []);

  return resumedPathname ?? routerPathname;
}

export type AppShellContext = OrganizationSwitcherData & {
  userId: string;
  avatarConfig: AvatarConfig;
  unreadNotifications: number;
  activeOrganizationName: string;
  brandName: string;
  brandLogoSmallUrl: string | null;
  brandLogoLargeUrl: string | null;
  brandFaviconUrl: string | null;
  brandLogoSmallInvertTheme: LogoInvertTheme;
  brandLogoLargeInvertTheme: LogoInvertTheme;
  brandHideName: boolean;
  activeMinistryType: MinistryType;
  isSuborganization: boolean;
};

interface AppShellProps {
  children: React.ReactNode;
  context: AppShellContext;
}

export function AppShellClient({ children, context }: AppShellProps) {
  const router = useRouter();
  const pathname = useActivePathname();
  const modules = context.enabledModules;
  const isRootContext = !context.isSuborganization;
  const isWorshipContext = isWorshipMinistry({
    ministryType: context.activeMinistryType,
    isSuborganization: context.isSuborganization,
  });
  const isNavItemVisible = (item: NavItem) => {
    if (item.module && !modules.includes(item.module)) return false;
    if (item.module === "rehearsals" && !isWorshipContext) return false;
    if (!isRootContext) return true;
    return !item.module || item.module === "home";
  };
  const visibleNav = NAV_ITEMS.filter(isNavItemVisible);
  const visibleSidebar = SIDEBAR_ITEMS.filter(isNavItemVisible);
  const notificationsEnabled = modules.includes("notifications");
  const { primary: mobilePrimaryNav, overflow: mobileOverflowNav } =
    splitMobileNav(visibleNav);

  const isWidePage =
    pathname === "/perfil/avatar" || pathname.startsWith("/perfil/avatar/");
  const isOrganizationAdmin = canShowOrganizationAdminNav(
    context.role,
    context.isSuborganization,
  );
  const isOrganizationLeader = isRootContext && context.role === "leader";
  const canAccessHelp =
    context.role === "master" ||
    context.role === "admin" ||
    context.role === "leader";
  const adminNavSections: {
    label: string;
    items: { href: string; label: string; icon: typeof CalendarDays }[];
  }[] = isOrganizationAdmin
    ? context.role === "master"
      ? [
          { label: "Administração", items: ADMIN_NAV_ITEMS },
          {
            label: "Admin master",
            items: [
              {
                href: "/admin/master",
                label: "Painel do admin master",
                icon: Crown,
              },
              {
                href: "/admin/organizacoes",
                label: "Organizações e módulos",
                icon: Building2,
              },
            ],
          },
        ]
      : [
          {
            label: "Organização",
            items: [
              {
                href: "/admin/organizacoes",
                label: "Organização e módulos",
                icon: Building2,
              },
            ],
          },
          { label: "Administração", items: ADMIN_NAV_ITEMS },
        ]
    : isOrganizationLeader
      ? [
          {
            label: "Gestão",
            items: [
              {
                href: "/admin/convites",
                label: "Convites e adesões",
                icon: Mail,
              },
              {
                href: "/admin/ajuda",
                label: "Guia de administração",
                icon: CircleHelp,
              },
            ],
          },
        ]
      : [];
  const activeOrganization = context.organizations.find(
    (organization) => organization.id === context.activeOrganizationId,
  );
  const parentOrganization = activeOrganization?.parentId
    ? context.organizations.find(
        (organization) => organization.id === activeOrganization.parentId,
      )
    : null;
  const activeContextLabel = parentOrganization
    ? `${parentOrganization.name} · ${activeOrganization?.name ?? context.activeOrganizationName}`
    : context.activeOrganizationName;
  const organizationData: OrganizationSwitcherData = {
    activeOrganizationId: context.activeOrganizationId,
    role: context.role,
    enabledModules: context.enabledModules,
    organizations: context.organizations,
  };

  useEffect(() => {
    if (!launchChecked) {
      launchChecked = true;
      const restoreHref = isStandaloneApp()
        ? resolveLaunchHref(pathname, readLastTab())
        : null;
      if (restoreHref) {
        restoreHrefPending = restoreHref;
        router.replace(restoreHref);
        return;
      }
    }

    if (restoreHrefPending) {
      if (pathname === "/") return;
      restoreHrefPending = null;
    }

    const activeTab = activeTabHref(pathname);
    if (activeTab) saveLastTab(activeTab);
  }, [pathname, router]);

  useEffect(() => {
    syncFaviconInDocument(document, context.brandFaviconUrl);
  }, [context.brandFaviconUrl, pathname]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      syncBrandMetadataInDocument(document, context.brandName);
    });
    return () => cancelAnimationFrame(frame);
  }, [context.brandName, pathname]);

  const brandMark = (compact: boolean) => {
    const logoUrl = compact
      ? (context.brandLogoLargeUrl ?? context.brandLogoSmallUrl)
      : (context.brandLogoSmallUrl ?? context.brandLogoLargeUrl);
    const invertTheme = compact
      ? context.brandLogoLargeInvertTheme
      : context.brandLogoSmallInvertTheme;
    return (
      <span className="inline-flex min-w-0 max-w-full items-center gap-2">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt=""
            className={cn(
              compact
                ? "h-9 w-auto max-w-36 object-contain"
                : "h-8 w-auto max-w-32 object-contain",
              logoInvertClass(invertTheme),
            )}
          />
        ) : (
          <LogoMark size={compact ? 26 : 30} />
        )}
        {context.brandHideName ? null : (
          <span
            className={cn(
              "min-w-0 truncate font-semibold leading-none tracking-[-0.03em]",
              compact ? "text-base" : "text-lg",
            )}
          >
            {context.brandName}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="flex min-h-dvh min-w-0 max-w-full flex-col overflow-x-clip bg-background text-foreground md:flex-row">
      <OfflineSync
        userId={context.userId}
        contextId={context.activeOrganizationId}
      />
      <PresenceHeartbeat />
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
      >
        Saltar para o conteúdo
      </a>

      <aside className="hidden md:flex md:fixed md:inset-y-0 md:w-64 md:flex-col border-r border-sidebar-border bg-sidebar">
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <Link
            href="/"
            prefetch
            aria-label={`${context.brandName}, página inicial`}
            className="min-w-0 flex-1 rounded-lg py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {brandMark(false)}
          </Link>
          <span className="ml-2 flex shrink-0 items-center gap-0.5">
            {canAccessHelp ? (
              <Link
                href="/admin/ajuda"
                prefetch
                aria-label="Guia de administração"
                title="Guia de administração"
                aria-current={pathname === "/admin/ajuda" ? "page" : undefined}
                className={cn(
                  "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
                  pathname === "/admin/ajuda"
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <CircleHelp className="size-4.5" aria-hidden="true" />
              </Link>
            ) : null}
            <ThemeToggle />
          </span>
        </div>

        <OrganizationSwitcher
          className="mx-3 mt-3"
          initialData={organizationData}
        />

        <nav
          className="flex-1 overflow-y-auto px-3 py-4"
          aria-label="Navegação principal"
        >
          <p className="px-2.5 pb-3 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
            Navegação
          </p>
          <div className="space-y-1">
            {visibleSidebar.map((item) => {
              const Icon = item.icon;
              const isActive = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex min-h-11 items-center gap-3 rounded-xl px-2.5 text-sm transition-[background-color,color,transform] duration-200 active:scale-[0.99]",
                    isActive
                      ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                      : "font-normal text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                      isActive
                        ? "bg-background/60 text-primary"
                        : "text-muted-foreground group-hover:text-sidebar-accent-foreground",
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="size-4.5" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.href === "/notificacoes" &&
                  context.unreadNotifications > 0 ? (
                    <span
                      className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground tabular-nums"
                      aria-label={`${context.unreadNotifications} notificações não lidas`}
                    >
                      {context.unreadNotifications > 9
                        ? "+9"
                        : context.unreadNotifications}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>

          {adminNavSections.map((section) => (
            <div
              key={section.label}
              className="mt-4 space-y-1 border-t border-sidebar-border pt-3"
            >
              <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                {section.label}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = isRouteActive(pathname, item.href);
                return (
                  <Link
                    key={`${item.href}-${item.label}`}
                    href={item.href}
                    prefetch
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group flex min-h-11 items-center gap-3 rounded-xl px-2.5 text-sm transition-[background-color,color,transform] duration-200 active:scale-[0.99]",
                      isActive
                        ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                        : "font-normal text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                        isActive
                          ? "bg-background/60 text-primary"
                          : "text-muted-foreground group-hover:text-sidebar-accent-foreground",
                      )}
                      aria-hidden="true"
                    >
                      <Icon className="size-4.5" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <UserMenu
          variant="sidebar"
          organizationData={organizationData}
          avatarConfig={context.avatarConfig}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pl-64 md:pb-0">
        <OfflineStatus />
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-background px-4 py-2 sm:px-5 md:hidden">
          <Link
            href="/"
            prefetch
            aria-label={`${context.brandName}, página inicial`}
            className="flex min-w-0 flex-1 flex-col rounded-lg py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {brandMark(true)}
            {activeContextLabel !== context.brandName ? (
              <span className="mt-1 flex min-w-0 items-start gap-1.5 text-[11px] leading-tight text-muted-foreground">
                <span
                  className="mt-1 size-1.5 shrink-0 rounded-full bg-primary/70"
                  aria-hidden="true"
                />
                <span className="min-w-0 wrap-break-word">
                  {activeContextLabel}
                </span>
              </span>
            ) : null}
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            {canAccessHelp ? (
              <Link
                href="/admin/ajuda"
                prefetch
                aria-label="Guia de administração"
                title="Guia de administração"
                aria-current={pathname === "/admin/ajuda" ? "page" : undefined}
                className={cn(
                  "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
                  pathname === "/admin/ajuda"
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <CircleHelp className="size-5" aria-hidden="true" />
              </Link>
            ) : null}
            {notificationsEnabled ? (
              <Link
                href="/notificacoes"
                prefetch
                aria-label="Notificações e instalação da aplicação"
                aria-current={pathname === "/notificacoes" ? "page" : undefined}
                className={cn(
                  "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-200 active:scale-95",
                  pathname === "/notificacoes"
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Bell className="size-5" aria-hidden="true" />
                {context.unreadNotifications > 0 ? (
                  <span
                    className="absolute top-1 right-1 inline-flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] leading-4 font-semibold text-primary-foreground tabular-nums"
                    aria-label={`${context.unreadNotifications} notificações não lidas`}
                  >
                    {context.unreadNotifications > 9
                      ? "+9"
                      : context.unreadNotifications}
                  </span>
                ) : null}
              </Link>
            ) : null}
            <ThemeToggle />
          </div>
        </header>

        <main
          id="conteudo"
          className={cn(
            "mx-auto w-full min-w-0 max-w-full flex-1 px-5 py-5 pb-8 md:px-10 md:py-10",
            isWidePage ? "max-w-5xl" : "max-w-3xl",
          )}
        >
          <PageTransition transitionKey={pathname}>{children}</PageTransition>
        </main>
      </div>

      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background md:hidden"
        aria-label="Navegação móvel"
      >
        <div
          className="grid h-16 items-stretch px-0.5"
          style={{
            gridTemplateColumns: `repeat(${mobilePrimaryNav.length + 1}, minmax(0, 1fr))`,
          }}
        >
          {mobilePrimaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = isRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                aria-current={isActive ? "page" : undefined}
                className={mobileNavItemClass}
              >
                <span
                  className={cn(
                    mobileNavPillClass,
                    isActive
                      ? "bg-accent text-accent-foreground shadow-sm"
                      : "bg-transparent text-muted-foreground group-hover:bg-secondary/70 group-hover:text-foreground group-active:scale-95",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-5 shrink-0 transition-transform duration-200 group-hover:scale-105",
                      isActive && "scale-105",
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      mobileNavLabelClass,
                      isActive ? "font-semibold" : "font-medium",
                    )}
                  >
                    {item.label}
                  </span>
                </span>
              </Link>
            );
          })}
          <UserMenu
            variant="mobile"
            organizationData={organizationData}
            avatarConfig={context.avatarConfig}
            overflowNavItems={mobileOverflowNav.map(
              ({ href, label, icon }) => ({ href, label, icon }),
            )}
          />
        </div>
      </nav>
      <PwaInstallTour active={pathname === "/"} />
    </div>
  );
}
