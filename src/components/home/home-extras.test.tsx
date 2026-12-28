import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getHomeCommunityData: vi.fn(),
  getOnlineOrganizationMembers: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));
vi.mock("@/lib/home/queries", () => ({
  getHomeCommunityData: mocks.getHomeCommunityData,
  getOnlineOrganizationMembers: mocks.getOnlineOrganizationMembers,
}));

import { HomeExtras } from "./home-extras";

function communityData(overrides?: {
  rehearsals?: {
    fixed: {
      id: string;
      kind: "fixed";
      name: string;
      weekday: number;
      date: null;
      startTime: string;
      description: null;
      replacesRehearsalId: null;
      replacesName: null;
      participants: [];
      replacement: null;
    }[];
    extraordinary: [];
  };
  suggestions?: {
    id: string;
    userId: string;
    title: string;
    artist: string | null;
    link: string | null;
    note: string | null;
    createdAt: string;
    userName: string;
  }[];
}) {
  return {
    notice: null,
    givingOptions: [],
    rehearsals: overrides?.rehearsals ?? { fixed: [], extraordinary: [] },
    suggestions: overrides?.suggestions ?? [],
    suggestionsTotal: overrides?.suggestions?.length ?? 0,
  };
}

function baseProps() {
  return {
    organizationId: "org-1",
    suborganizationId: null as string | null,
    currentUserId: "user-1",
    canManage: false,
    canAddToRepertoire: false,
    showRehearsals: false,
    showSuggestions: false,
  };
}

describe("HomeExtras", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getOnlineOrganizationMembers.mockResolvedValue({
      count: 2,
      members: [],
    });
  });

  it("não mostra nem carrega ensaios e sugestões fora do ministério de Louvor", async () => {
    mocks.getHomeCommunityData.mockResolvedValue(communityData());

    const html = renderToStaticMarkup(await HomeExtras(baseProps()));

    expect(html).toContain("Membros online");
    expect(html).not.toContain("Ensaios");
    expect(html).not.toContain("Sugestões de louvores");
    expect(mocks.getHomeCommunityData).toHaveBeenCalledWith("org-1", null, {
      includeRehearsals: false,
      includeSuggestions: false,
    });
  });

  it("mostra ensaios e sugestões no ministério de Louvor, incluindo estados vazios", async () => {
    mocks.getHomeCommunityData.mockResolvedValue(communityData());

    const html = renderToStaticMarkup(
      await HomeExtras({
        ...baseProps(),
        suborganizationId: "louvor-1",
        showRehearsals: true,
        showSuggestions: true,
      }),
    );

    expect(html).toContain("Ensaios");
    expect(html).toContain("Ainda não há ensaios agendados para o Louvor");
    expect(html).toContain("Sugestões de louvores");
    expect(html).toContain("Ainda não há sugestões de louvores");
    expect(mocks.getHomeCommunityData).toHaveBeenCalledWith(
      "org-1",
      "louvor-1",
      { includeRehearsals: true, includeSuggestions: true },
    );
  });

  it("lista os ensaios e sugestões quando existem dados", async () => {
    mocks.getHomeCommunityData.mockResolvedValue(
      communityData({
        rehearsals: {
          fixed: [
            {
              id: "r-1",
              kind: "fixed",
              name: "Ensaio de quarta",
              weekday: 3,
              date: null,
              startTime: "19:30",
              description: null,
              replacesRehearsalId: null,
              replacesName: null,
              participants: [],
              replacement: null,
            },
          ],
          extraordinary: [],
        },
        suggestions: [
          {
            id: "s-1",
            userId: "user-1",
            title: "Grande é o Senhor",
            artist: "Casa Worship",
            link: null,
            note: null,
            createdAt: "2026-12-28T10:00:00.000Z",
            userName: "Ana",
          },
        ],
      }),
    );

    const html = renderToStaticMarkup(
      await HomeExtras({
        ...baseProps(),
        showRehearsals: true,
        showSuggestions: true,
        canAddToRepertoire: true,
      }),
    );

    expect(html).toContain("Ensaio de quarta");
    expect(html).toContain("Grande é o Senhor");
    expect(html).toContain("Sugerida por");
    expect(html).toContain("suggestionId=s-1");
    expect(html).toContain("Apagar sugestão");
  });
});
