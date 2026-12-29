const MOBILE_PRIMARY_HREFS = new Set([
  "/",
  "/repertorio",
  "/eventos",
  "/membros",
]);

export function splitMobileNav<T extends { href: string }>(
  items: T[],
): {
  primary: T[];
  overflow: T[];
} {
  return {
    primary: items.filter((item) => MOBILE_PRIMARY_HREFS.has(item.href)),
    overflow: items.filter((item) => !MOBILE_PRIMARY_HREFS.has(item.href)),
  };
}
