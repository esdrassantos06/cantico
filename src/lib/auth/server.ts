import { and, eq, gt, isNull } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db";
import {
  account,
  invitation,
  organization,
  organizationMember,
  session,
  user as userTable,
  verification,
} from "@/lib/db/schema";
import { legacyRoleToOrganizationRole } from "./policy";
import { parseServerEnv } from "@/lib/env";
import { sendPasswordResetEmail } from "@/lib/email/brevo";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import {
  AUTH_SESSION_EXPIRES_IN_SECONDS,
  AUTH_SESSION_UPDATE_AGE_SECONDS,
  PASSWORD_RESET_TTL_SECONDS,
  normalizeEmail,
} from "./policy";

function createAuth() {
  const env = parseServerEnv();
  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET não está configurada");
  }

  const db = getDb();
  const socialProviders =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : undefined;

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL ?? "http://localhost:3000",
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: userTable, session, account, verification },
    }),
    disabledPaths: ["/request-password-reset"],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 8,
      resetPasswordTokenExpiresIn: PASSWORD_RESET_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        const [org] = await db
          .select({
            name: organization.name,
            logoSmallUrl: organization.logoSmallUrl,
            logoLargeUrl: organization.logoLargeUrl,
          })
          .from(organizationMember)
          .innerJoin(
            organization,
            eq(organization.id, organizationMember.organizationId),
          )
          .where(eq(organizationMember.userId, user.id))
          .limit(1);
        await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          url,
          brandName: org?.name,
          brandLogoUrl: org?.logoLargeUrl ?? org?.logoSmallUrl ?? null,
        });
      },
    },
    socialProviders,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "user",
          input: false,
        },
      },
      validateUserInfo: async ({ user }) => {
        const email =
          typeof user.email === "string" ? normalizeEmail(user.email) : "";
        if (!email) return { error: "invite_required" };

        const existing = await db
          .select({ id: userTable.id })
          .from(userTable)
          .where(eq(userTable.email, email))
          .limit(1);
        if (existing.length > 0) return;

        const pending = await db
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
        if (pending.length > 0) return;

        return {
          error: "invite_required",
          errorDescription: "O acesso é apenas por convite.",
        };
      },
    },
    session: {
      expiresIn: AUTH_SESSION_EXPIRES_IN_SECONDS,
      updateAge: AUTH_SESSION_UPDATE_AGE_SECONDS,
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: [
          "x-vercel-forwarded-for",
          "x-forwarded-for",
          "x-real-ip",
        ],
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 120,
      customStorage: {
        consume: async (key, rule) => {
          const result = await consumeRateLimit(key, {
            windowMs: rule.window * 1000,
            max: rule.max,
          });
          return {
            allowed: result.allowed,
            retryAfter: result.retryAfterSeconds,
          };
        },
      },
      customRules: {
        "/sign-in/email": { window: 10, max: 5 },
        "/sign-in/social": { window: 60, max: 10 },
        "/reset-password": { window: 60, max: 5 },
        "/sign-out": { window: 60, max: 20 },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (createdUser) => {
            const email = normalizeEmail(createdUser.email);
            const pending = await db
              .select({ role: invitation.role })
              .from(invitation)
              .where(
                and(
                  eq(invitation.email, email),
                  isNull(invitation.acceptedAt),
                  gt(invitation.expiresAt, new Date()),
                ),
              )
              .limit(1);
            const invite = pending[0];
            if (!invite) return;
            return {
              data: {
                ...createdUser,
                role: invite.role,
                emailVerified: true,
              },
            };
          },
          after: async (createdUser) => {
            const email = normalizeEmail(createdUser.email);
            const [pending] = await db
              .select({
                id: invitation.id,
                organizationId: invitation.organizationId,
                role: invitation.role,
              })
              .from(invitation)
              .where(
                and(
                  eq(invitation.email, email),
                  isNull(invitation.acceptedAt),
                  gt(invitation.expiresAt, new Date()),
                ),
              )
              .limit(1);
            if (pending) {
              await db
                .insert(organizationMember)
                .values({
                  organizationId: pending.organizationId,
                  userId: createdUser.id,
                  role: legacyRoleToOrganizationRole(pending.role),
                })
                .onConflictDoNothing();
            }
            await db
              .update(invitation)
              .set({ acceptedAt: new Date() })
              .where(
                and(eq(invitation.email, email), isNull(invitation.acceptedAt)),
              );
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

declare global {
  var __canticoAuth: AuthInstance | undefined;
}

export function getAuth(): AuthInstance {
  if (!globalThis.__canticoAuth) {
    globalThis.__canticoAuth = createAuth();
  }
  return globalThis.__canticoAuth;
}
