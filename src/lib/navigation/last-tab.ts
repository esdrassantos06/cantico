export const NAV_TAB_HREFS = [
  "/",
  "/repertorio",
  "/eventos",
  "/agenda",
  "/historico",
] as const;

export type NavTabHref = (typeof NAV_TAB_HREFS)[number];

export const LAST_TAB_STORAGE_KEY = "cantico:last-tab";

export function isNavTabHref(value: unknown): value is NavTabHref {
  return (
    typeof value === "string" &&
    (NAV_TAB_HREFS as readonly string[]).includes(value)
  );
}

export function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function activeTabHref(pathname: string): NavTabHref | null {
  for (const href of NAV_TAB_HREFS) {
    if (isRouteActive(pathname, href)) return href;
  }
  return null;
}

export function resolveLaunchHref(
  pathname: string,
  lastTab: NavTabHref | null,
): NavTabHref | null {
  if (pathname !== "/" || !lastTab || lastTab === "/") return null;
  return lastTab;
}

export function readLastTab(): NavTabHref | null {
  try {
    if (typeof window === "undefined") return null;
    const value = window.localStorage.getItem(LAST_TAB_STORAGE_KEY);
    return isNavTabHref(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveLastTab(href: NavTabHref): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LAST_TAB_STORAGE_KEY, href);
  } catch {
    // Armazenamento indisponível (modo privado ou política do navegador).
  }
}

export function clearLastTab(): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(LAST_TAB_STORAGE_KEY);
  } catch {
    // Armazenamento indisponível (modo privado ou política do navegador).
  }
}

export function isStandaloneApp(): boolean {
  if (typeof window === "undefined") return false;
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return standalone || iosStandalone;
}
