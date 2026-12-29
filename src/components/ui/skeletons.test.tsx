import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  LoginPageSkeleton,
  OfflineEventsPageSkeleton,
  OfflineRepertoirePageSkeleton,
  PrivacyPageSkeleton,
  StatusPageSkeleton,
} from "./skeletons";

describe("skeletons", () => {
  it("renderiza esqueletos acessíveis para páginas sem carregamento assíncrono", () => {
    for (const markup of [
      renderToStaticMarkup(<LoginPageSkeleton />),
      renderToStaticMarkup(<PrivacyPageSkeleton />),
      renderToStaticMarkup(<StatusPageSkeleton />),
    ]) {
      expect(markup).toContain('role="status"');
      expect(markup).toContain('aria-busy="true"');
      expect(markup).toContain("skeleton-shimmer");
    }
  });

  it("renderiza esqueletos das páginas offline com a geometria do conteúdo", () => {
    const eventsHtml = renderToStaticMarkup(<OfflineEventsPageSkeleton />);
    const repertoireHtml = renderToStaticMarkup(
      <OfflineRepertoirePageSkeleton />,
    );

    expect(eventsHtml).toContain("A carregar eventos offline");
    expect(eventsHtml).toContain("skeleton-shimmer");
    expect(repertoireHtml).toContain("A carregar repertório offline");
    expect(repertoireHtml).toContain("skeleton-shimmer");
  });
});
