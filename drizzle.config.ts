import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://louvor:change_me_local_password@127.0.0.1:5432/louvor_dev",
  },
  verbose: true,
  strict: true,
});
