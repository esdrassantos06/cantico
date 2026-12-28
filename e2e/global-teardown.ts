import { Client } from "pg";

export default async function globalTeardown() {
  const adminDatabaseUrl = process.env.E2E_ADMIN_DATABASE_URL;
  const databaseName = process.env.E2E_DATABASE_NAME;
  if (!adminDatabaseUrl || !databaseName) return;
  if (!/^cantico_e2e_[0-9]+_[0-9]+$/.test(databaseName)) return;

  const admin = new Client({ connectionString: adminDatabaseUrl });
  await admin.connect();
  try {
    await admin.query(
      `DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`,
    );
  } finally {
    await admin.end();
  }
}
