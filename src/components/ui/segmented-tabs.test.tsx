import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  SegmentedTabs,
  nextEnabledTabValue,
  type SegmentedTabItem,
} from "./segmented-tabs";

const items: SegmentedTabItem[] = [
  { value: "official", label: "Oficial" },
  { value: "external", label: "Externas" },
];

describe("SegmentedTabs", () => {
  it("liga cada tab ao painel e usa roving tabindex", () => {
    const html = renderToStaticMarkup(
      <SegmentedTabs
        idBase="bank"
        ariaLabel="Banco de músicas"
        items={items}
        value="official"
        onValueChange={() => undefined}
      />,
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-label="Banco de músicas"');
    expect(html).toContain('id="bank-tab-official"');
    expect(html).toContain('aria-controls="bank-panel"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('tabindex="-1"');
  });
});

describe("nextEnabledTabValue", () => {
  const tabItems: SegmentedTabItem[] = [
    { value: "a", label: "A" },
    { value: "b", label: "B", disabled: true },
    { value: "c", label: "C" },
  ];

  it("avança e retrocede saltando tabs desativados com wrap", () => {
    expect(nextEnabledTabValue(tabItems, "a", "ArrowRight")).toBe("c");
    expect(nextEnabledTabValue(tabItems, "c", "ArrowLeft")).toBe("a");
    expect(nextEnabledTabValue(tabItems, "c", "ArrowRight")).toBe("a");
  });

  it("vai para o primeiro e último com Home e End", () => {
    expect(nextEnabledTabValue(tabItems, "a", "End")).toBe("c");
    expect(nextEnabledTabValue(tabItems, "c", "Home")).toBe("a");
  });

  it("ignora teclas sem ação", () => {
    expect(nextEnabledTabValue(tabItems, "a", "Enter")).toBeNull();
  });
});
