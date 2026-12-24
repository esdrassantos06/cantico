import { spawnSync } from "node:child_process";

const proc = process as unknown as { loadEnvFile?: (path: string) => void };
try {
  proc.loadEnvFile?.(".env.local");
} catch {
  // CI fornece as variáveis diretamente no ambiente.
}

const result = spawnSync(
  process.execPath,
  [
    "./node_modules/vitest/vitest.mjs",
    "run",
    "src/integration",
  ],
  {
    stdio: "inherit",
    env: { ...process.env, RUN_INTEGRATION_TESTS: "1" },
  },
);
process.exit(result.status ?? 1);
