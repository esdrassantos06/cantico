import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));

import { getAdminMembersData } from "./members";

describe("getAdminMembersData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("inclui admin masters globais mesmo sem associação direta à organização", async () => {
    const suborganizations = [{ id: "sub-1", name: "Louvor" }];
    const rootMembers = [
      {
        id: "admin-1",
        name: "Ana Admin",
        email: "ana@igreja.org",
        role: "admin",
        isMasterAdmin: false,
      },
    ];
    const masterAdmins = [
      {
        id: "master-1",
        name: "Miguel Master",
        email: "miguel@igreja.org",
      },
    ];
    const tags = [{ userId: "master-1", tag: "Voz" }];
    const assignments = [
      {
        userId: "master-1",
        ministryId: "sub-1",
        ministryName: "Louvor",
      },
    ];

    let call = 0;
    const select = vi.fn().mockImplementation(() => {
      call += 1;
      if (call === 1) {
        return {
          from: () => ({
            where: () => ({
              orderBy: async () => suborganizations,
            }),
          }),
        };
      }
      if (call === 2) {
        return {
          from: () => ({
            innerJoin: () => ({
              where: () => ({
                orderBy: async () => rootMembers,
              }),
            }),
          }),
        };
      }
      if (call === 3) {
        return {
          from: () => ({
            where: () => ({
              orderBy: async () => masterAdmins,
            }),
          }),
        };
      }
      if (call === 4) {
        return {
          from: () => Promise.resolve(tags),
        };
      }
      return {
        from: () => ({
          innerJoin: () => ({
            where: async () => assignments,
          }),
        }),
      };
    });
    mocks.getDb.mockReturnValue({ select });

    const result = await getAdminMembersData("org-1");

    expect(result.members).toEqual([
      {
        id: "admin-1",
        name: "Ana Admin",
        email: "ana@igreja.org",
        role: "admin",
        tags: [],
        ministries: [],
      },
      {
        id: "master-1",
        name: "Miguel Master",
        email: "miguel@igreja.org",
        role: "master",
        tags: ["Voz"],
        ministries: [{ id: "sub-1", name: "Louvor" }],
      },
    ]);
    expect(result.allMinistries).toEqual(suborganizations);
  });
});
