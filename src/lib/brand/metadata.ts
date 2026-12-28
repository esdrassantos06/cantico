import { SITE_NAME } from "@/lib/metadata";

function replaceBrandSuffix(text: string, brandName: string): string {
  return text
    .replaceAll(` · ${SITE_NAME}`, ` · ${brandName}`)
    .replace(new RegExp(`^${SITE_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} · `), `${brandName} · `);
}

export function syncBrandMetadataInDocument(
  doc: Document,
  brandNameValue: string | null | undefined,
): void {
  const brandName = brandNameValue?.trim() || SITE_NAME;
  doc.title = replaceBrandSuffix(doc.title, brandName);

  const setMeta = (selector: string, attribute: string, value: string) => {
    const element = doc.querySelector<HTMLMetaElement>(selector);
    if (element) element.setAttribute(attribute, value);
  };

  setMeta('meta[name="application-name"]', "content", brandName);
  setMeta('meta[name="apple-mobile-web-app-title"]', "content", brandName);
  setMeta('meta[property="og:site_name"]', "content", brandName);

  for (const selector of [
    'meta[property="og:title"]',
    'meta[name="twitter:title"]',
  ]) {
    const element = doc.querySelector<HTMLMetaElement>(selector);
    const content = element?.getAttribute("content");
    if (element && content) {
      element.setAttribute(
        "content",
        replaceBrandSuffix(content, brandName),
      );
    }
  }
}
