import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));

import { getActiveOrganizationForUser, getUserOrganizations } from "./context";

const modules = [
  "home",
  "repertoire",
  "events",
  "agenda",
  "history",
  "notifications",
];

const rows = [
  {
    id: "org-1",
    name: "Igreja A",
    kind: "church" as const,
    parentId: null,
    role: "admin",
    enabledModules: modules,
  },
  {
    id: "org-2",
    name: "Banda B",
    kind: "band",
    parentId: null,
    role: "leader",
    enabledModules: modules,
  },
];

const allOrganizations: {
  id: string;
  name: string;
  kind: "church" | "band" | "suborganization";
  parentId: string | null;
  enabledModules: string[];
}[] = [
  {
    id: "org-1",
    name: "Igreja A",
    kind: "church",
    parentId: null,
    enabledModules: modules,
  },
  {
    id: "org-2",
    name: "Banda B",
    kind: "band",
    parentId: null,
    enabledModules: modules,
  },
];

function mockOrganizations({
  account = { isMasterAdmin: false },
  organizations = allOrganizations,
  memberships = rows,
  children = [] as typeof allOrganizations,
}: {
  account?: { isMasterAdmin: boolean };
  organizations?: (typeof allOrganizations)[number][];
  memberships?: (typeof rows)[number][];
  children?: (typeof allOrganizations)[number][];
} = {}) {
  let call = 0;
  const select = vi.fn().mockImplementation(() => {
    call += 1;
    if (call === 1) {
      return {
        from: () => ({
          where: () => ({
            limit: async () => [account],
          }),
        }),
      };
    }
    if (call === 2) {
      if (account.isMasterAdmin) {
        return {
          from: () => ({
            orderBy: async () => organizations,
          }),
        };
      }
      return {
        from: () => ({
          innerJoin: () => ({
            where: async () => memberships,
          }),
        }),
      };
    }
    return {
      from: () => ({
        where: () => {
          const result = Promise.resolve(children) as Promise<
            typeof children
          > & {
            limit?: (count: number) => Promise<
              {
                name: string;
                logoSmallUrl: null;
                logoLargeUrl: null;
                faviconUrl: null;
                logoSmallInvertTheme: null;
                logoLargeInvertTheme: null;
              }[]
            >;
          };
          result.limit = async () => [
            {
              name: "Igreja A",
              logoSmallUrl: null,
              logoLargeUrl: null,
              faviconUrl: null,
              logoSmallInvertTheme: null,
              logoLargeInvertTheme: null,
              hideBrandName: false,
            },
          ];
          return result;
        },
      }),
    };
  });
  mocks.getDb.mockReturnValue({ select });
}

describe("organizações do utilizador", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOrganizations();
  });

  it("lista as organizações principais com o papel de cada uma", async () => {
    const organizations = await getUserOrganizations("user-1");
    expect(organizations).toMatchObject([
      {
        id: "org-2",
        name: "Banda B",
        kind: "band",
        role: "leader",
        parentId: null,
        rootOrganizationId: "org-2",
      },
      {
        id: "org-1",
        name: "Igreja A",
        kind: "church",
        role: "admin",
        parentId: null,
        rootOrganizationId: "org-1",
      },
    ]);
  });

  it("admin master vê todas as organizações principais", async () => {
    mockOrganizations({ account: { isMasterAdmin: true } });
    const organizations = await getUserOrganizations("master-1");
    expect(organizations).toMatchObject([
      { id: "org-2", name: "Banda B", role: "master" },
      { id: "org-1", name: "Igreja A", role: "master" },
    ]);
  });

  it("inclui suborganizações geridas pelo admin da igreja", async () => {
    mockOrganizations({
      memberships: [rows[0]],
      children: [
        {
          ...allOrganizations[0],
          id: "sub-1",
          name: "Louvor",
          kind: "suborganization" as const,
          parentId: "org-1",
        },
      ],
    });
    const organizations = await getUserOrganizations("user-1");
    expect(organizations.find((item) => item.id === "sub-1")).toMatchObject({
      name: "Louvor",
      role: "admin",
      rootOrganizationId: "org-1",
    });
  });

  it("escolhe a organização guardada no cookie quando é membro", async () => {
    mocks.cookies.mockResolvedValue({
      get: () => ({ value: "org-2" }),
    });
    const active = await getActiveOrganizationForUser("user-1");
    expect(active).toMatchObject({
      organizationId: "org-2",
      activeOrganizationId: "org-2",
      organizationName: "Banda B",
      role: "leader",
    });
    expect(active?.organizations).toHaveLength(2);
  });

  it("cai na primeira organização se o cookie for inválido", async () => {
    mocks.cookies.mockResolvedValue({
      get: () => ({ value: "org-inexistente" }),
    });
    const active = await getActiveOrganizationForUser("user-1");
    expect(active?.activeOrganizationId).toBe("org-2");
  });

  it("devolve null quando o utilizador não pertence a nenhuma organização", async () => {
    mockOrganizations({ memberships: [] });
    expect(await getActiveOrganizationForUser("user-1")).toBeNull();
  });
});
