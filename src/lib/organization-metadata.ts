import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { buildPageMetadata, SITE_DESCRIPTION } from "@/lib/metadata";

export async function buildOrganizationPageMetadata(
  title: string,
  description: string = SITE_DESCRIPTION,
): Promise<Metadata> {
  const user = await getCurrentUser();
  if (!user) return buildPageMetadata(title, description);
  return buildPageMetadata(title, description, {
    brandName: user.brandName,
    brandLogoUrl: user.brandLogoLargeUrl ?? user.brandLogoSmallUrl,
    faviconUrl: user.brandFaviconUrl,
  });
}
