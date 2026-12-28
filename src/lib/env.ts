import { z } from "zod";

const booleanStringSchema = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const strictBooleanStringSchema = z
  .enum(["true", "false"])
  .default("true")
  .transform((value) => value === "true");

const enabledBooleanStringSchema = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const positiveIntegerStringSchema = (fallback: number) =>
  z.coerce.number().int().min(1).max(3650).default(fallback);

export const serverEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    APP_TIMEZONE: z.string().min(1).default("Europe/Lisbon"),
    DEFAULT_EVENT_TIME: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Formato esperado HH:MM")
      .default("10:00"),
    AUDIT_RETENTION_DAYS: positiveIntegerStringSchema(365),
    NOTIFICATION_RETENTION_DAYS: positiveIntegerStringSchema(90),
    PRIVACY_CONTACT_EMAIL: z.email().optional(),
    DATABASE_URL: z
      .url("DATABASE_URL deve ser uma URL de ligação PostgreSQL válida")
      .refine(
        (url) =>
          url.startsWith("postgres://") || url.startsWith("postgresql://"),
        "DATABASE_URL deve usar o protocolo postgres:// ou postgresql://",
      ),
    DATABASE_SSL: booleanStringSchema,
    DATABASE_SSL_CA: z.string().optional(),
    DATABASE_SSL_REJECT_UNAUTHORIZED: strictBooleanStringSchema,
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    BETTER_AUTH_URL: z.url().optional(),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    BREVO_API_KEY: z.string().optional(),
    BREVO_API_URL: z.url().default("https://api.brevo.com/v3/smtp/email"),
    BREVO_API_URL_ALLOW_OVERRIDE: enabledBooleanStringSchema,
    EMAIL_FROM: z.string().optional(),
    REDIS_URL: z
      .url()
      .refine(
        (url) => url.startsWith("rediss://"),
        "REDIS_URL deve usar o protocolo rediss:// com TLS",
      )
      .optional(),
    REDIS_TLS_CA: z.string().optional(),
    REDIS_KEY_PREFIX: z
      .string()
      .regex(
        /^[A-Za-z0-9:_-]+$/,
        "REDIS_KEY_PREFIX contém caracteres inválidos",
      )
      .default("cantico:rate-limit"),
    S3_ENDPOINT: z.url().optional(),
    S3_REGION: z.string().default("garage"),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_BUCKET: z.string().optional(),
    YOUTUBE_API_KEY: z.string().optional(),
    SPOTIFY_CLIENT_ID: z.string().optional(),
    SPOTIFY_CLIENT_SECRET: z.string().optional(),
    SPOTIFY_MARKET: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (
      env.NODE_ENV === "production" &&
      env.BREVO_API_URL !== "https://api.brevo.com/v3/smtp/email" &&
      !env.BREVO_API_URL_ALLOW_OVERRIDE
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["BREVO_API_URL"],
        message:
          "BREVO_API_URL só pode ser alterada em produção com BREVO_API_URL_ALLOW_OVERRIDE=true",
      });
    }
  });

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Cântico"),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function parseServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  return serverEnvSchema.parse(source);
}

export function parsePublicEnv(
  source: Record<string, string | undefined> = process.env,
): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_APP_NAME: source.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: source.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
  });
}
