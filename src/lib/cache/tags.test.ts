import { describe, expect, it } from "vitest";
import { CACHE_TAGS, NON_CACHEABLE_DOMAINS } from "./tags";

describe("cache tags", () => {
  it("gera tags determinísticas para músicas oficiais e externas", () => {
    expect(CACHE_TAGS.officialSongs).toBe("songs:official");
    expect(CACHE_TAGS.officialSong("abc-123")).toBe("songs:official:abc-123");
    expect(CACHE_TAGS.externalSong("ext-456")).toBe("songs:external:ext-456");
    expect(CACHE_TAGS.publicSongPage("slug-1")).toBe("public:song:slug-1");
  });

  it("lista explicitamente domínios sensíveis que nunca devem usar cache compartilhado", () => {
    expect(NON_CACHEABLE_DOMAINS).toContain("session");
    expect(NON_CACHEABLE_DOMAINS).toContain("permissions");
    expect(NON_CACHEABLE_DOMAINS).toContain("push_subscription");
  });
});
