export type FaviconLink = {
  rel: string;
  href: string;
  type?: string;
  sizes?: string;
};

export const DEFAULT_FAVICON_LINKS: FaviconLink[] = [
  { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
  {
    rel: "icon",
    href: "/icons/icon-192x192.png",
    type: "image/png",
    sizes: "192x192",
  },
  {
    rel: "icon",
    href: "/icons/icon-512x512.png",
    type: "image/png",
    sizes: "512x512",
  },
  {
    rel: "apple-touch-icon",
    href: "/icons/apple-touch-icon.png",
    sizes: "180x180",
    type: "image/png",
  },
];

export function faviconLinksFor(url: string | null | undefined): FaviconLink[] {
  const customUrl = url?.trim();
  if (!customUrl) return DEFAULT_FAVICON_LINKS;
  return [
    { rel: "icon", href: customUrl },
    { rel: "apple-touch-icon", href: customUrl },
  ];
}

function applyFaviconLink(link: HTMLLinkElement, item: FaviconLink): void {
  link.rel = item.rel;
  link.href = item.href;
  if (item.type) {
    link.type = item.type;
  } else {
    link.removeAttribute("type");
  }
  if (item.sizes) {
    link.sizes = item.sizes;
  } else {
    link.removeAttribute("sizes");
  }
}

export function syncFaviconInDocument(
  doc: Document,
  url: string | null | undefined,
): void {
  const customUrl = url?.trim();
  const existing = Array.from(
    doc.querySelectorAll<HTMLLinkElement>(
      'link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="shortcut icon"]',
    ),
  );
  const links = faviconLinksFor(url);

  if (existing.length > 0) {
    if (customUrl) {
      for (const link of existing) {
        applyFaviconLink(link, {
          rel: link.rel === "apple-touch-icon" ? "apple-touch-icon" : "icon",
          href: customUrl,
        });
      }
      return;
    }
    const icons = links.filter((item) => item.rel === "icon");
    const apple = links.find((item) => item.rel === "apple-touch-icon");
    let iconIndex = 0;
    for (const link of existing) {
      if (link.rel === "apple-touch-icon" && apple) {
        applyFaviconLink(link, apple);
      } else {
        const item = icons[iconIndex] ?? icons[icons.length - 1];
        iconIndex += 1;
        if (item) applyFaviconLink(link, item);
      }
    }
    return;
  }

  for (const item of links) {
    const link = doc.createElement("link");
    applyFaviconLink(link, item);
    doc.head.appendChild(link);
  }
}
