import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AVATAR_DEFAULTS } from "@/lib/avatar/config";
import { MembersAdminClient } from "./members-admin-client";

describe("MembersAdminClient", () => {
  it("mostra admin masters na lista de membros e nas suborganizações", () => {
    const html = renderToStaticMarkup(
      <MembersAdminClient
        adminId="admin-1"
        adminRole="master"
        organizationName="Igreja"
        suborganizations={[{ id: "sub-1", name: "Louvor" }]}
        members={[
          {
            id: "master-1",
            name: "Miguel Master",
            email: "miguel@igreja.org",
            role: "master",
            tags: [],
            ministries: [{ id: "sub-1", name: "Louvor" }],
            avatar: { ...AVATAR_DEFAULTS },
          },
          {
            id: "admin-1",
            name: "Ana Admin",
            email: "ana@igreja.org",
            role: "admin",
            tags: [],
            ministries: [],
            avatar: { ...AVATAR_DEFAULTS },
          },
        ]}
      />,
    );

    expect(html).toContain("Miguel Master");
    expect(html).toContain("Ana Admin");
    expect(html).toContain("2 membros");
    expect(html).toContain("1 membro");
  });
});
