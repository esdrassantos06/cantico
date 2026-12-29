export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getAssetBaseUrl(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

interface EmailLayoutInput {
  preheader: string;
  eyebrow: string;
  title: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  afterCtaHtml?: string;
  footerNote: string;
  brandName?: string;
  brandLogoUrl?: string | null;
}

function renderEmailLayout(input: EmailLayoutInput): string {
  const safeCtaUrl = escapeHtml(input.ctaUrl);
  const baseUrl = getAssetBaseUrl(input.ctaUrl);
  const brandName = input.brandName?.trim() || "Cântico";
  const rawLogoUrl = input.brandLogoUrl?.trim();
  const logoUrl = rawLogoUrl
    ? rawLogoUrl.startsWith("/") && baseUrl
      ? `${baseUrl}${rawLogoUrl}`
      : rawLogoUrl
    : baseUrl
      ? `${baseUrl}/icons/icon-192x192.png`
      : null;

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <meta name="supported-color-schemes" content="light dark" />
    <title>${escapeHtml(input.title)}</title>
    <style>
      @media (prefers-color-scheme: dark) {
        .email-bg { background-color: #111214 !important; }
        .email-card { background-color: #16181b !important; border-color: #27272a !important; }
        .email-title { color: #f4f4f0 !important; }
        .email-text { color: #d4d4d8 !important; }
        .email-muted { color: #a1a1aa !important; }
        .email-divider { border-color: #27272a !important; }
        .email-chip { background-color: #132a27 !important; color: #5eead4 !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f2;" class="email-bg">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${escapeHtml(input.preheader)}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f4f4f2;padding:32px 12px;" class="email-bg">
      <tr>
        <td align="center" style="padding:0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
            <tr>
              <td style="padding:0 4px 20px 4px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    ${
                      logoUrl
                        ? `<td style="padding:0 10px 0 0;vertical-align:middle;"><img src="${escapeHtml(logoUrl)}" width="36" height="36" alt="${escapeHtml(brandName)}" style="display:block;width:36px;height:36px;border-radius:10px;border:0;" /></td>`
                        : ""
                    }
                    <td style="vertical-align:middle;">
                      <span style="font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:-0.03em;color:#18181b;" class="email-title">${escapeHtml(brandName)}</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:18px;" class="email-card">
                  <tr>
                    <td style="padding:36px 32px 32px 32px;">
                      <p style="margin:0 0 10px 0;font-family:'JetBrains Mono',SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#0f766e;">
                        ${escapeHtml(input.eyebrow)}
                      </p>
                      <h1 style="margin:0 0 16px 0;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:26px;line-height:1.2;font-weight:600;letter-spacing:-0.03em;color:#18181b;" class="email-title">
                        ${escapeHtml(input.title)}
                      </h1>
                      <div style="font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#18181b;" class="email-text">
                        ${input.bodyHtml}
                      </div>
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0 0;">
                        <tr>
                          <td align="center" bgcolor="#0f766e" style="border-radius:999px;background-color:#0f766e;">
                            <a href="${safeCtaUrl}" target="_blank" rel="noreferrer" style="display:inline-block;padding:14px 28px;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;line-height:1.2;color:#fcfcfa;text-decoration:none;border-radius:999px;">
                              ${escapeHtml(input.ctaLabel)}
                            </a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:18px 0 0 0;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#5c5c66;word-break:break-all;" class="email-muted">
                        Se o botão não funcionar, copie e abra este endereço no navegador:<br />
                        <a href="${safeCtaUrl}" target="_blank" rel="noreferrer" style="color:#0f766e;text-decoration:underline;">${safeCtaUrl}</a>
                      </p>
                      <hr style="margin:28px 0 20px 0;border:none;border-top:1px solid #e4e4e7;" class="email-divider" />
                      ${input.afterCtaHtml ?? ""}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 4px 0 4px;">
                <p style="margin:0;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#5c5c66;" class="email-muted">
                  ${input.footerNote}
                </p>
                <p style="margin:6px 0 0 0;font-family:'JetBrains Mono',SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;letter-spacing:0.06em;text-transform:uppercase;color:#71717a;" class="email-muted">
                  ${escapeHtml(brandName)} · Repertório e Escalas
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderInviteEmail(input: {
  invitedByName: string;
  role: "admin" | "user";
  inviteUrl: string;
  brandName?: string;
  brandLogoUrl?: string | null;
}): { subject: string; text: string; html: string } {
  const brandName = input.brandName?.trim() || "Cântico";
  const roleLabel = input.role === "admin" ? "Administrador" : "Membro";
  const subject = `Convite para ${brandName}`;
  const text = `${input.invitedByName} convidou-o para ${brandName} como ${roleLabel}.\n\nAceite o convite em: ${input.inviteUrl}\n\nO link expira em 7 dias.`;
  const bodyHtml = `
    <p style="margin:0 0 14px 0;">
      ${escapeHtml(input.invitedByName)} convidou-o para <strong style="font-weight:600;">${escapeHtml(brandName)}</strong> como:
    </p>
    <p style="margin:0 0 4px 0;">
      <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#e6f7f3;color:#0b5f57;font-size:13px;font-weight:600;" class="email-chip">${roleLabel}</span>
    </p>
    <p style="margin:14px 0 0 0;">
      ${escapeHtml(brandName)} reúne o repertório, as escalas e os avisos da equipa de louvor num só lugar, para preparar cada culto com clareza.
    </p>
  `;
  const afterCtaHtml = `
    <p style="margin:0 0 8px 0;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;font-weight:600;color:#18181b;" class="email-title">
      O link expira em 7 dias.
    </p>
    <p style="margin:0;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#5c5c66;" class="email-muted">
      Se não esperava este convite, pode ignorar este email. O acesso a ${escapeHtml(brandName)} é apenas por convite.
    </p>
  `;
  const html = renderEmailLayout({
    preheader: `${input.invitedByName} convidou-o para ${brandName} como ${roleLabel}.`,
    eyebrow: "Convite",
    title: `Foi convidado para ${brandName}`,
    bodyHtml,
    ctaLabel: "Aceitar convite",
    ctaUrl: input.inviteUrl,
    afterCtaHtml,
    footerNote: `Este email foi enviado por um administrador de ${brandName}. Não responda a esta mensagem.`,
    brandName,
    brandLogoUrl: input.brandLogoUrl,
  });
  return { subject, text, html };
}

export function renderPasswordResetEmail(input: {
  name: string;
  url: string;
  brandName?: string;
  brandLogoUrl?: string | null;
}): { subject: string; text: string; html: string } {
  const brandName = input.brandName?.trim() || "Cântico";
  const subject = `Redefinir palavra-passe · ${brandName}`;
  const text = `Olá, ${input.name}.\n\nRedefina a sua palavra-passe em: ${input.url}`;
  const bodyHtml = `
    <p style="margin:0 0 14px 0;">
      Olá, ${escapeHtml(input.name)}.
    </p>
    <p style="margin:0;">
      Recebemos um pedido para redefinir a palavra-passe da sua conta em ${escapeHtml(brandName)}. Use o botão abaixo para criar uma nova palavra-passe.
    </p>
  `;
  const afterCtaHtml = `
    <p style="margin:0;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#5c5c66;" class="email-muted">
      Se não solicitou esta alteração, ignore este email. A sua palavra-passe continua a mesma.
    </p>
  `;
  const html = renderEmailLayout({
    preheader: `Redefina a palavra-passe da sua conta em ${brandName}.`,
    eyebrow: "Segurança",
    title: "Redefinir palavra-passe",
    bodyHtml,
    ctaLabel: "Redefinir palavra-passe",
    ctaUrl: input.url,
    afterCtaHtml,
    footerNote:
      "Este email foi enviado porque alguém pediu a redefinição de palavra-passe.",
    brandName,
    brandLogoUrl: input.brandLogoUrl,
  });
  return { subject, text, html };
}

export function renderNoticeEmail(input: {
  eyebrow?: string;
  title: string;
  message: string;
  ctaLabel?: string;
  ctaUrl: string;
  footerNote?: string;
  brandName?: string;
  brandLogoUrl?: string | null;
}): { subject: string; text: string; html: string } {
  const brandName = input.brandName?.trim() || "Cântico";
  const subject = input.title;
  const text = `${input.title}\n\n${input.message}\n\n${input.ctaUrl}`;
  const bodyHtml = `<p style="margin:0;">${escapeHtml(input.message).replaceAll("\n", "<br />")}</p>`;
  const html = renderEmailLayout({
    preheader: input.message.slice(0, 140),
    eyebrow: input.eyebrow ?? "Aviso",
    title: input.title,
    bodyHtml,
    ctaLabel: input.ctaLabel ?? "Abrir o Cântico",
    ctaUrl: input.ctaUrl,
    footerNote: input.footerNote ?? `Este email foi enviado por ${brandName}.`,
    brandName,
    brandLogoUrl: input.brandLogoUrl,
  });
  return { subject, text, html };
}
