import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { normalizeEmail } from "../src/lib/auth/policy";
import { getDb } from "../src/lib/db";
import { account, user } from "../src/lib/db/schema";

async function upsertCredentialUser(input: {
  email: string;
  password: string;
  name: string;
  role: "admin" | "user";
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
    });
  } else {
    await db
      .update(user)
      .set({ name: input.name, role: input.role, emailVerified: true })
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
}

async function main() {
  await upsertCredentialUser({
    email: process.env.E2E_ADMIN_EMAIL ?? "admin@example.test",
    password: process.env.E2E_ADMIN_PASSWORD ?? "admin-e2e-password",
    name: "Admin E2E",
    role: "admin",
  });
  await upsertCredentialUser({
    email: process.env.E2E_MEMBER_EMAIL ?? "membro@example.test",
    password: process.env.E2E_MEMBER_PASSWORD ?? "member-e2e-password",
    name: "Membro E2E",
    role: "user",
  });
  console.log("Utilizadores E2E prontos.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
