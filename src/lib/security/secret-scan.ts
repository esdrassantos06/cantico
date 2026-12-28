const SECRET_PATTERNS: { name: string; pattern: RegExp }[] = [
  {
    name: "private key block",
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  },
  {
    name: "non-empty BETTER_AUTH_SECRET",
    pattern: /^BETTER_AUTH_SECRET=(?!replace_with)(?!change_me)(?!"?$).{8,}/m,
  },
  {
    name: "non-empty VAPID_PRIVATE_KEY",
    pattern: /^VAPID_PRIVATE_KEY=(?!replace_with)(?!change_me)(?!"?$).{8,}/m,
  },
  {
    name: "non-empty BREVO_API_KEY",
    pattern: /^BREVO_API_KEY=(?!replace_with)(?!change_me)(?!"?$).{8,}/m,
  },
  {
    name: "Google OAuth secret",
    pattern: /^GOOGLE_CLIENT_SECRET=(?!replace_with)(?!change_me)(?!"?$).{8,}/m,
  },
  {
    name: "hardcoded database password",
    pattern:
      /postgres(?:ql)?:\/\/[^:\s]+:(?!change_me_local_password)(?!\[REDACTED\])[^@\s]{8,}@/i,
  },
];

export function scanTextForSecrets(
  content: string,
): { name: string; line: number }[] {
  const findings: { name: string; line: number }[] = [];
  const lines = content.split(/\r?\n/);
  for (const { name, pattern } of SECRET_PATTERNS) {
    for (let index = 0; index < lines.length; index += 1) {
      if (pattern.test(lines[index])) {
        findings.push({ name, line: index + 1 });
      }
    }
  }
  return findings;
}
