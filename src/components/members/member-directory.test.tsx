import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AVATAR_DEFAULTS } from "@/lib/avatar/config";
import type {
  MinistryMember,
  MinistryMemberProfile,
} from "@/lib/members/queries";
import { MemberProfileView, MembersDirectory } from "./member-directory";

const member: MinistryMember = {
  id: "user-1",
  name: "Ana Silva",
  bio: "Guitarrista e vocalista.",
  role: "minister",
  joinedAt: "2026-03-14T10:00:00.000Z",
  avatar: {
    ...AVATAR_DEFAULTS,
    hair: "long",
    instrument: "guitar",
    instrumentColor: "sunburst",
  },
  instruments: ["Guitarra", "Vocal"],
};

const profile: MinistryMemberProfile = {
  ...member,
  ministryName: "Louvor",
};

describe("MembersDirectory", () => {
  it("mostra avatar, nome, papel, instrumentos e ligação ao perfil", () => {
    const html = renderToStaticMarkup(
      <MembersDirectory
        members={[member]}
        currentUserId="user-1"
        ministryName="Louvor"
      />,
    );
    expect(html).toContain("Ana Silva");
    expect(html).toContain('href="/membros/user-1"');
    expect(html).toContain("Ministro");
    expect(html).toContain("Guitarrista e vocalista.");
    expect(html).toContain("Guitarra · Vocal");
    expect(html).toContain("<svg");
    expect(html).toContain("Você");
    expect(html).toContain("O email não é partilhado");
    expect(html).toContain("avatar-motion");
  });

  it("apresenta estado vazio quando o ministério não tem membros", () => {
    const html = renderToStaticMarkup(
      <MembersDirectory
        members={[]}
        currentUserId="user-1"
        ministryName="Louvor"
      />,
    );
    expect(html).toContain("Ainda sem membros neste ministério");
  });
});

describe("MemberProfileView", () => {
  it("mostra o perfil do membro sem expor email", () => {
    const privateMember = {
      ...profile,
      email: "segredo@igreja.example",
    } as MinistryMemberProfile;
    const html = renderToStaticMarkup(
      <MemberProfileView member={privateMember} isSelf={false} />,
    );
    expect(html).toContain("Ana Silva");
    expect(html).toContain("Louvor");
    expect(html).toContain("Guitarrista e vocalista.");
    expect(html).toContain("Guitarra");
    expect(html).toContain("Vocal");
    expect(html).toContain("Março de 2026");
    expect(html).toContain("avatar-motion");
    expect(html).toContain("Avatar de Ana Silva");
    expect(html).not.toContain("segredo@igreja.example");
    expect(html).not.toContain("Editar avatar");
  });

  it("permite ao próprio membro abrir o editor de avatar", () => {
    const html = renderToStaticMarkup(
      <MemberProfileView member={profile} isSelf />,
    );
    expect(html).toContain('href="/perfil/avatar"');
    expect(html).toContain("Editar avatar");
    expect(html).toContain("Você");
  });
});
