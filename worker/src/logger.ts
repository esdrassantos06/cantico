const REDACTED_KEYS = new Set([
  "password",
  "secret",
  "token",
  "authorization",
  "vapid_private_key",
  "database_url",
  "api_key",
  "auth",
  "p256dh",
]);

export type LogLevel = "info" | "warn" | "error";

export function sanitizeMeta(
  meta?: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (!meta) return undefined;

  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      clean[key] = "[REDACTED]";
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

export function logWorker(
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>,
): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: "cantico-worker",
    message,
    ...(meta ? { meta: sanitizeMeta(meta) } : {}),
  };

  const output = JSON.stringify(entry);
  if (level === "error") {
    console.error(output);
  } else {
    console.log(output);
  }
}
