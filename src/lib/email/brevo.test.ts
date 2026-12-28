import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendInviteEmail, sendPasswordResetEmail } from "./brevo";

describe("Brevo email sender", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgresql://user:pass@localhost:5432/cantico");
    vi.stubEnv("BREVO_API_KEY", "test-key");
    vi.stubEnv("EMAIL_FROM", "Cântico <cantico@example.com>");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("envia convite pela API do Brevo com remetente sem domínio próprio", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ messageId: "abc" }), { status: 201 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await sendInviteEmail({
      to: "ana@igreja.org",
      inviteUrl: "https://app.vercel.app/convite/tok",
      role: "user",
      invitedByName: "Admin",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    const body = JSON.parse(String(init.body));
    expect(body.sender).toEqual({
      name: "Cântico",
      email: "cantico@example.com",
    });
    expect(body.to).toEqual([{ email: "ana@igreja.org" }]);
    expect(body.textContent).toContain("https://app.vercel.app/convite/tok");
  });

  it("usa o nome da organização no assunto, texto e HTML do convite", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendInviteEmail({
      to: "ana@igreja.org",
      inviteUrl: "https://app.vercel.app/convite/tok",
      role: "user",
      invitedByName: "Admin",
      brandName: "Igreja A",
      brandLogoUrl: "/api/media/logo.png",
    });

    const body = JSON.parse(
      String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body),
    );
    expect(body.subject).toBe("Convite para Igreja A");
    expect(body.textContent).toContain("convidou-o para Igreja A");
    expect(body.htmlContent).toContain("Igreja A");
    expect(body.htmlContent).not.toContain("Cântico");
    expect(body.htmlContent).toContain(
      "https://app.vercel.app/api/media/logo.png",
    );
  });

  it("inclui template de marca com CTA, papel e rodapé no HTML do convite", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendInviteEmail({
      to: "ana@igreja.org",
      inviteUrl: "https://app.vercel.app/convite/tok?a=1&b=2",
      role: "admin",
      invitedByName: 'Ana <script>alert("x")</script>',
    });

    const body = JSON.parse(
      String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body),
    );
    expect(body.htmlContent).toContain("<!doctype html>");
    expect(body.htmlContent).toContain('role="presentation"');
    expect(body.htmlContent).toContain("Administrador");
    expect(body.htmlContent).toContain(
      "https://app.vercel.app/icons/icon-192x192.png",
    );
    expect(body.htmlContent).toContain(
      "https://app.vercel.app/convite/tok?a=1&amp;b=2",
    );
    expect(body.htmlContent).toContain(
      "Ana &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
    expect(body.htmlContent).not.toContain("<script>");
    expect(body.htmlContent).toContain("Cântico");
    expect(body.htmlContent).toContain("O link expira em 7 dias.");
  });

  it("envia email de redefinição com template de marca e dados escapados", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendPasswordResetEmail({
      to: "ana@igreja.org",
      name: "Ana & João",
      url: "https://app.vercel.app/redefinir?token=abc",
    });

    const body = JSON.parse(
      String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body),
    );
    expect(body.subject).toBe("Redefinir palavra-passe · Cântico");
    expect(body.textContent).toContain(
      "https://app.vercel.app/redefinir?token=abc",
    );
    expect(body.htmlContent).toContain("Ana &amp; João");
    expect(body.htmlContent).toContain(
      "https://app.vercel.app/redefinir?token=abc",
    );
    expect(body.htmlContent).toContain(
      "https://app.vercel.app/icons/icon-192x192.png",
    );
    expect(body.htmlContent).toContain("Se não solicitou");
  });

  it("permite URL de teste do Brevo fora de produção", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("BREVO_API_URL", "http://127.0.0.1:4010/v3/smtp/email");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendPasswordResetEmail({
      to: "ana@igreja.org",
      name: "Ana",
      url: "https://app.example/redefinir?token=abc",
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "http://127.0.0.1:4010/v3/smtp/email",
    );
  });

  it("lança erro com a mensagem devolvida pelo Brevo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "Sender not valid" }), {
          status: 400,
        }),
      ),
    );

    await expect(
      sendInviteEmail({
        to: "ana@igreja.org",
        inviteUrl: "https://app.vercel.app/convite/tok",
        role: "admin",
        invitedByName: "Admin",
      }),
    ).rejects.toThrow("Sender not valid");
  });
});
