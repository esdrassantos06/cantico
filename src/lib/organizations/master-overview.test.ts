import { describe, expect, it } from "vitest";
import { buildMasterOverview } from "./master-overview";

const baseOrganization = {
  kind: "church",
  enabledModules: ["home", "events"],
};

describe("buildMasterOverview", () => {
  it("agrega membros das suborganizações e ordena organizações", () => {
    const overview = buildMasterOverview({
      organizations: [
        { ...baseOrganization, id: "org-b", name: "Igreja B", parentId: null },
        { ...baseOrganization, id: "org-a", name: "Igreja A", parentId: null },
        {
          ...baseOrganization,
          id: "sub-b",
          name: "Louvor",
          parentId: "org-a",
          enabledModules: ["home", "repertoire"],
        },
        {
          ...baseOrganization,
          id: "sub-a",
          name: "Kids",
          parentId: "org-a",
        },
      ],
      memberCounts: [
        { organizationId: "org-a", value: 10 },
        { organizationId: "org-b", value: 4 },
        { organizationId: "sub-a", value: 2 },
        { organizationId: "sub-b", value: 3 },
      ],
    });

    expect(overview.roots.map((root) => root.name)).toEqual([
      "Igreja A",
      "Igreja B",
    ]);
    expect(overview.roots[0]).toMatchObject({
      name: "Igreja A",
      members: 15,
      suborganizations: [
        { id: "sub-a", name: "Kids" },
        { id: "sub-b", name: "Louvor" },
      ],
    });
    expect(overview.totalSuborganizations).toBe(2);
    expect(overview.totalMembers).toBe(19);
  });

  it("normaliza módulos inválidos e devolve resumo vazio sem organizações", () => {
    const overview = buildMasterOverview({
      organizations: [
        {
          ...baseOrganization,
          id: "org-a",
          name: "Igreja A",
          parentId: null,
          enabledModules: ["home", "unknown"],
        },
      ],
      memberCounts: [],
    });

    expect(overview.roots[0]?.enabledModules).toEqual(["home"]);
    expect(
      buildMasterOverview({ organizations: [], memberCounts: [] }),
    ).toEqual({ roots: [], totalSuborganizations: 0, totalMembers: 0 });
  });
});
