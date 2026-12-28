import { randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { normalizeEmail } from "../src/lib/auth/policy";
import { getDb } from "../src/lib/db";
import {
  account,
  invitation,
  organization,
  organizationMember,
  user,
} from "../src/lib/db/schema";

async function main() {
  const email = process.env.ADMIN_EMAIL
    ? normalizeEmail(process.env.ADMIN_EMAIL)
    : "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = process.env.ADMIN_NAME?.trim() || "Administrador";

  if (!email) throw new Error("Defina ADMIN_EMAIL");
  if (password.length < 8) {
    throw new Error("Defina ADMIN_PASSWORD com ao menos 8 caracteres");
  }

  const db = getDb();
  const [rootOrganization] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(isNull(organization.parentId))
    .limit(1);
  const organizationId =
    rootOrganization?.id ??
    (
      await db
        .insert(organization)
        .values({ name: "Organização principal", kind: "church" })
        .returning({ id: organization.id })
    )[0].id;

  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (existing) {
    await db
      .update(user)
      .set({ role: "admin", isMasterAdmin: true })
      .where(eq(user.id, existing.id));
    await db
      .insert(organizationMember)
      .values({ organizationId, userId: existing.id, role: "admin" })
      .onConflictDoUpdate({
        target: [organizationMember.organizationId, organizationMember.userId],
        set: { role: "admin" },
      });
    console.log(`Usuário existente promovido a admin: ${email}`);
    return;
  }

  const [pending] = await db
    .select({ id: invitation.id })
    .from(invitation)
    .where(
      and(
        eq(invitation.email, email),
        isNull(invitation.acceptedAt),
        gt(invitation.expiresAt, new Date()),
      ),
    )
    .limit(1);

  const userId = randomUUID();
  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      name,
      email,
      emailVerified: true,
      role: "admin",
      isMasterAdmin: true,
    });
    await tx.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });
    await tx.insert(organizationMember).values({
      organizationId,
      userId,
      role: "admin",
    });
    if (pending) {
      await tx
        .update(invitation)
        .set({ acceptedAt: new Date() })
        .where(eq(invitation.id, pending.id));
    }
  });

  console.log(`Administrador criado: ${email}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
