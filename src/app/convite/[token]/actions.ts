"use server";

import { randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuth } from "@/lib/auth/server";
import { isInviteUsable, normalizeEmail } from "@/lib/auth/policy";
import { getDb } from "@/lib/db";
import { account, invitation, user } from "@/lib/db/schema";

const acceptInviteSchema = z.object({
  token: z.string().min(1),
  name: z.string().min(2, "Informe seu nome completo."),
  password: z
    .string()
    .min(8, "A senha precisa ter ao menos 8 caracteres.")
    .max(128),
});

export type AcceptInviteState = { error?: string } | undefined;

export async function acceptInviteAction(
  _previousState: AcceptInviteState,
  formData: FormData,
): Promise<AcceptInviteState> {
  const parsed = acceptInviteSchema.safeParse({
    token: formData.get("token"),
    name: formData.get("name"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const db = getDb();
  const [invite] = await db
    .select()
    .from(invitation)
    .where(eq(invitation.token, parsed.data.token))
    .limit(1);
  if (!invite || !isInviteUsable(invite)) {
    return { error: "Convite inválido ou expirado." };
  }

  const email = normalizeEmail(invite.email);
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  if (existing) {
    return { error: "Já existe uma conta para este email." };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const userId = randomUUID();

  try {
    await db.transaction(async (tx) => {
      const claimed = await tx
        .update(invitation)
        .set({ acceptedAt: new Date() })
        .where(
          and(
            eq(invitation.id, invite.id),
            isNull(invitation.acceptedAt),
            gt(invitation.expiresAt, new Date()),
          ),
        )
        .returning({ id: invitation.id });
      if (claimed.length === 0) throw new Error("INVITE_UNAVAILABLE");

      await tx.insert(user).values({
        id: userId,
        name: parsed.data.name.trim(),
        email,
        emailVerified: true,
        role: invite.role,
      });
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVITE_UNAVAILABLE") {
      return { error: "Convite inválido ou expirado." };
    }
    return { error: "Não foi possível concluir o cadastro." };
  }

  try {
    await getAuth().api.signInEmail({
      body: { email, password: parsed.data.password },
      headers: await headers(),
    });
  } catch {
    return {
      error: "Conta criada, mas não foi possível entrar. Tente fazer login.",
    };
  }

  redirect("/");
}
