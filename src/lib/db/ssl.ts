export type DatabaseSslConfig =
  | false
  | {
      rejectUnauthorized: boolean;
      ca?: string;
    };

function decodeCaCertificate(raw: string): string {
  const trimmed = raw.trim();
  const candidate = trimmed.includes("BEGIN CERTIFICATE")
    ? trimmed.replace(/\\n/g, "\n")
    : Buffer.from(trimmed, "base64").toString("utf8");

  if (
    !candidate.includes("BEGIN CERTIFICATE") ||
    !candidate.includes("END CERTIFICATE")
  ) {
    throw new Error(
      "DATABASE_SSL_CA deve conter um certificado PEM em base64",
    );
  }

  return `${candidate.trim()}\n`;
}

export function stripSslModeFromUrl(url: string): string {
  const parsed = new URL(url);
  if (!parsed.searchParams.has("sslmode")) {
    return url;
  }
  parsed.searchParams.delete("sslmode");
  return parsed.toString();
}

export function createDatabaseSslConfig(
  enabled: boolean,
  ca?: string,
  rejectUnauthorized = true,
): DatabaseSslConfig {
  if (!enabled) {
    return false;
  }

  if (!ca) {
    return { rejectUnauthorized };
  }

  return {
    ca: decodeCaCertificate(ca),
    rejectUnauthorized,
  };
}
