import { randomUUID } from "node:crypto";
import { eq, isNull } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { normalizeEmail } from "../src/lib/auth/policy";
import { getDb } from "../src/lib/db";
import {
  account,
  organization,
  organizationMember,
  user,
} from "../src/lib/db/schema";

async function getRootOrganizationId(): Promise<string> {
  const db = getDb();
  const [existing] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(isNull(organization.parentId))
    .limit(1);
  if (existing) return existing.id;
  const [created] = await db
    .insert(organization)
    .values({ name: "Organização principal", kind: "church" })
    .returning({ id: organization.id });
  return created.id;
}

async function upsertCredentialUser(input: {
  email: string;
  password: string;
  name: string;
  role: "admin" | "user";
  organizationId: string;
}) {
  const db = getDb();
  const email = normalizeEmail(input.email);
  const passwordHash = await hashPassword(input.password);
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  let userId = existing?.id;
  if (!userId) {
    userId = randomUUID();
    await db.insert(user).values({
      id: userId,
      name: input.name,
      email,
      emailVerified: true,
      role: input.role,
      isMasterAdmin: input.role === "admin",
    });
  } else {
    await db
      .update(user)
      .set({
        name: input.name,
        role: input.role,
        emailVerified: true,
        isMasterAdmin: input.role === "admin",
      })
      .where(eq(user.id, userId));
    await db.delete(account).where(eq(account.userId, userId));
  }

  await db.insert(account).values({
    id: randomUUID(),
    accountId: userId,
    providerId: "credential",
    userId,
    password: passwordHash,
  });

  await db
    .insert(organizationMember)
    .values({
      organizationId: input.organizationId,
      userId,
      role: input.role === "admin" ? "admin" : "member",
    })
    .onConflictDoUpdate({
      target: [organizationMember.organizationId, organizationMember.userId],
      set: { role: input.role === "admin" ? "admin" : "member" },
    });
}

async function main() {
  const organizationId = await getRootOrganizationId();
  await upsertCredentialUser({
    email: process.env.E2E_ADMIN_EMAIL ?? "admin@example.test",
    password: process.env.E2E_ADMIN_PASSWORD ?? "admin-e2e-password",
    name: "Admin E2E",
    role: "admin",
    organizationId,
  });
  await upsertCredentialUser({
    email: process.env.E2E_MEMBER_EMAIL ?? "membro@example.test",
    password: process.env.E2E_MEMBER_PASSWORD ?? "member-e2e-password",
    name: "Membro E2E",
    role: "user",
    organizationId,
  });
  console.log("Utilizadores E2E prontos.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
