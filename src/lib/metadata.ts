import type { Metadata } from "next";

import { parsePublicEnv } from "@/lib/env";

export const SITE_NAME = parsePublicEnv().NEXT_PUBLIC_APP_NAME;
export const SITE_TITLE = `${SITE_NAME} · Repertório e Escalas`;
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
  const customBrandName = options.brandName?.trim();
  const brandName = customBrandName || SITE_NAME;
  const socialTitle = `${title} · ${brandName}`;

  return {
    title: customBrandName ? { absolute: socialTitle } : title,
    description,
    ...(options.faviconUrl
      ? {
          icons: {
            icon: [{ url: options.faviconUrl }],
            apple: [{ url: options.faviconUrl }],
          },
        }
      : {}),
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
