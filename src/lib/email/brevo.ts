import { parseServerEnv } from "@/lib/env";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getSender(): { name?: string; email: string } {
  const env = parseServerEnv();
  const raw = env.EMAIL_FROM?.trim();
  if (!raw) throw new Error("EMAIL_FROM não está configurada");

  const match = raw.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1] || undefined, email: match[2].trim() };
  }
  return { email: raw };
}

async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const env = parseServerEnv();
  if (!env.BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY não está configurada");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: getSender(),
      to: [{ email: input.to }],
      subject: input.subject,
      textContent: input.text,
      htmlContent: input.html,
    }),
  });

  if (!response.ok) {
    let message = `Falha ao enviar email (${response.status})`;
    try {
      const data = (await response.json()) as { message?: string };
      if (data.message) message = data.message;
    } catch {
      /* resposta sem JSON */
    }
    throw new Error(message);
  }
}

export async function sendInviteEmail(input: {
  to: string;
  inviteUrl: string;
  role: "admin" | "user";
  invitedByName: string;
}): Promise<void> {
  const roleLabel = input.role === "admin" ? "Administrador" : "Membro";
  await sendEmail({
    to: input.to,
    subject: "Convite para o Cântico",
    text: `${input.invitedByName} convidou você para o Cântico como ${roleLabel}.\n\nAceite o convite em: ${input.inviteUrl}\n\nO link expira em 7 dias.`,
    html: `<p>${escapeHtml(input.invitedByName)} convidou você para o <strong>Cântico</strong> como ${roleLabel}.</p><p><a href="${escapeHtml(input.inviteUrl)}">Aceitar convite</a></p><p>O link expira em 7 dias.</p>`,
  });
}

export async function sendPasswordResetEmail(input: {
  to: string;
  name: string;
  url: string;
}): Promise<void> {
  await sendEmail({
    to: input.to,
    subject: "Redefinir senha do Cântico",
    text: `Olá, ${input.name}.\n\nRedefina sua senha em: ${input.url}`,
    html: `<p>Olá, ${escapeHtml(input.name)}.</p><p><a href="${escapeHtml(input.url)}">Redefinir senha</a></p>`,
  });
}
