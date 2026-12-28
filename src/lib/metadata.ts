import type { Metadata } from "next";

import { parsePublicEnv } from "@/lib/env";

export const SITE_NAME = parsePublicEnv().NEXT_PUBLIC_APP_NAME;
export const SITE_TITLE = "Cântico · Repertório e Escalas";
export const SITE_DESCRIPTION =
  "Repertório musical, versões, eventos, setlists e escalas de ministros de louvor em uma PWA mobile-first.";

export function buildPageMetadata(
  title: string,
  description: string = SITE_DESCRIPTION,
  options: {
    brandName?: string;
    brandLogoUrl?: string | null;
    faviconUrl?: string | null;
  } = {},
): Metadata {
  const brandName = options.brandName?.trim() || SITE_NAME;
  const socialTitle = `${title} · ${brandName}`;

  return {
    title,
    description,
    ...(options.faviconUrl ? { icons: { icon: options.faviconUrl } } : {}),
    openGraph: {
      title: socialTitle,
      description,
      siteName: brandName,
      locale: "pt_PT",
      type: "website",
      ...(options.brandLogoUrl
        ? { images: [{ url: options.brandLogoUrl, alt: brandName }] }
        : {}),
    },
    twitter: {
      card: options.brandLogoUrl ? "summary_large_image" : "summary",
      title: socialTitle,
      description,
      ...(options.brandLogoUrl ? { images: [options.brandLogoUrl] } : {}),
    },
  };
}
