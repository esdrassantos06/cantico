import { spawnSync } from "node:child_process";
import { Client } from "pg";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} não está definido para os testes E2E`);
  return value;
}

export default async function globalSetup() {
  const adminDatabaseUrl = requiredEnv("E2E_ADMIN_DATABASE_URL");
  const databaseName = requiredEnv("E2E_DATABASE_NAME");
  const e2eDatabaseUrl = requiredEnv("E2E_DATABASE_URL");
  if (!/^cantico_e2e_[0-9]+_[0-9]+$/.test(databaseName)) {
    throw new Error("Nome da base E2E inválido");
  }

  const admin = new Client({ connectionString: adminDatabaseUrl });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
  } finally {
    await admin.end();
  }

  const env = {
    ...process.env,
    DATABASE_URL: e2eDatabaseUrl,
    DATABASE_SSL: "false",
  };
  for (const args of [
    ["exec", "drizzle-kit", "migrate"],
    ["exec", "tsx", "scripts/e2e-seed.ts"],
  ]) {
    const result = spawnSync("pnpm", args, {
      cwd: process.cwd(),
      env,
      stdio: "inherit",
    });
    if (result.status !== 0) {
      throw new Error(`Falha ao preparar a base E2E: pnpm ${args.join(" ")}`);
    }
  }
}
