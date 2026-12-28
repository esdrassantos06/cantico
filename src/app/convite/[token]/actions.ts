"use server";

import { randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { cookies, headers } from "next/headers";
import {
  acceptInviteSchema,
  type AcceptInviteInput,
  isInviteUsable,
  legacyRoleToOrganizationRole,
  normalizeEmail,
} from "@/lib/auth/policy";
import { getAuth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import {
  account,
  invitation,
  organizationMember,
  user,
} from "@/lib/db/schema";
import { ACTIVE_ORGANIZATION_COOKIE } from "@/lib/organizations/context";

export type AcceptInviteState = { error?: string; success?: string };

export async function acceptInviteAction(
  input: AcceptInviteInput,
): Promise<AcceptInviteState> {
  const parsed = acceptInviteSchema.safeParse(input);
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
      await tx.insert(organizationMember).values({
        organizationId: invite.organizationId,
        userId,
        role: legacyRoleToOrganizationRole(invite.role),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVITE_UNAVAILABLE") {
      return { error: "Convite inválido ou expirado." };
    }
    return { error: "Não foi possível concluir o cadastro." };
  }

  try {
    (await cookies()).set(ACTIVE_ORGANIZATION_COOKIE, invite.organizationId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    await getAuth().api.signInEmail({
      body: { email, password: parsed.data.password },
      headers: await headers(),
    });
  } catch {
    return {
      error: "Conta criada, mas não foi possível entrar. Tente fazer login.",
    };
  }

  return { success: "Conta criada. Bem-vindo ao Cântico." };
}
