import type { Metadata } from "next";

export const SITE_NAME = "Cântico";
export const SITE_TITLE = "Cântico · Repertório e Escalas";
export const SITE_DESCRIPTION =
  "Repertório musical, versões, eventos, setlists e escalas de ministros de louvor em uma PWA mobile-first.";

export function buildPageMetadata(
  title: string,
  description: string = SITE_DESCRIPTION,
): Metadata {
  const socialTitle = `${title} · ${SITE_NAME}`;

  return {
    title,
    description,
    openGraph: {
      title: socialTitle,
      description,
      siteName: SITE_NAME,
      locale: "pt_BR",
      type: "website",
    },
    twitter: {
      card: "summary",
      title: socialTitle,
      description,
    },
  };
}
