import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendInviteEmail } from "./brevo";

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
    const fetchMock = vi.fn().mockResolvedValue(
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

  it("lança erro com a mensagem devolvida pelo Brevo", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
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
