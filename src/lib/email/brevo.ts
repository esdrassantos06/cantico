import { parseServerEnv } from "@/lib/env";
import {
  renderInviteEmail,
  renderPasswordResetEmail,
} from "@/lib/email/templates";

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
  const { subject, text, html } = renderInviteEmail({
    invitedByName: input.invitedByName,
    role: input.role,
    inviteUrl: input.inviteUrl,
  });
  await sendEmail({
    to: input.to,
    subject,
    text,
    html,
  });
}

export async function sendPasswordResetEmail(input: {
  to: string;
  name: string;
  url: string;
}): Promise<void> {
  const { subject, text, html } = renderPasswordResetEmail({
    name: input.name,
    url: input.url,
  });
  await sendEmail({
    to: input.to,
    subject,
    text,
    html,
  });
}
