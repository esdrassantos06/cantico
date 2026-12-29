import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdminHelpGuide } from "@/components/admin/admin-help-guide";

describe("AdminHelpGuide", () => {
  it("explica as áreas de administração e liga às páginas respetivas", () => {
    const html = renderToStaticMarkup(<AdminHelpGuide role="admin" />);

    expect(html).toContain("Administrador");
    expect(html).toContain("Configurações da organização");
    expect(html).toContain("Membros e suborganizações");
    expect(html).toContain("Convites e adesões");
    expect(html).toContain("Eventos e escalas");
    expect(html).toContain("Repertório");
    expect(html).toContain("Registo de auditoria");
    expect(html).toContain('href="/admin/configuracoes"');
    expect(html).toContain('href="/admin/membros"');
    expect(html).toContain('href="/admin/convites"');
    expect(html).toContain('href="/admin/auditoria"');
  });

  it("distingue o resumo de líder e de admin master", () => {
    const leaderHtml = renderToStaticMarkup(<AdminHelpGuide role="leader" />);
    const masterHtml = renderToStaticMarkup(<AdminHelpGuide role="master" />);

    expect(leaderHtml).toContain("Líder");
    expect(leaderHtml).toContain("convites e ensaios");
    expect(masterHtml).toContain("Admin master");
    expect(masterHtml).toContain("acesso global a todas as organizações");
  });
});
