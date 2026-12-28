import { defineConfig, devices } from "@playwright/test";

const proc = process as unknown as {
  loadEnvFile?: (path: string) => void;
};
try {
  proc.loadEnvFile?.(".env.local");
} catch {
  // Em CI as variáveis são fornecidas diretamente pelo ambiente.
}

const PORT = 3100;
const EMAIL_PORT = 4010;
const baseURL = `http://127.0.0.1:${PORT}`;
const adminDatabaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://cantico:change_me_local_password@127.0.0.1:5432/cantico_dev";
const e2eDatabaseName = `cantico_e2e_${process.pid}_${Date.now()}`;
const e2eDatabaseUrl = (() => {
  const url = new URL(adminDatabaseUrl);
  url.pathname = `/${e2eDatabaseName}`;
  return url.toString();
})();
process.env.E2E_ADMIN_DATABASE_URL = adminDatabaseUrl;
process.env.E2E_DATABASE_NAME = e2eDatabaseName;
process.env.E2E_DATABASE_URL = e2eDatabaseUrl;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    reducedMotion: "reduce",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "pnpm exec tsx scripts/e2e-email-server.ts",
      url: `http://127.0.0.1:${EMAIL_PORT}/messages`,
      reuseExistingServer: !process.env.CI,
      env: { E2E_EMAIL_PORT: String(EMAIL_PORT) },
    },
    {
      command: "pnpm exec next start -p 3100",
      url: baseURL,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        NODE_ENV: "production",
        DATABASE_URL: e2eDatabaseUrl,
        DATABASE_SSL: "false",
        APP_TIMEZONE: "Europe/Lisbon",
        NEXT_PUBLIC_APP_URL: baseURL,
        NEXT_PUBLIC_APP_NAME: "Cântico",
        BETTER_AUTH_SECRET:
          "e2e-only-secret-not-used-in-production-32chars",
        BETTER_AUTH_URL: baseURL,
        BREVO_API_KEY: "e2e-only-brevo-key",
        BREVO_API_URL: `http://127.0.0.1:${EMAIL_PORT}/v3/smtp/email`,
        BREVO_API_URL_ALLOW_OVERRIDE: "true",
        EMAIL_FROM: "Cântico <cantico@example.test>",
        E2E_ADMIN_EMAIL: "admin@example.test",
        E2E_ADMIN_PASSWORD: "admin-e2e-password",
        E2E_MEMBER_EMAIL: "membro@example.test",
        E2E_MEMBER_PASSWORD: "member-e2e-password",
      },
    },
  ],
});
