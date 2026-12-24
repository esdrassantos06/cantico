import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { scanTextForSecrets } from "../src/lib/security/secret-scan";

const files = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean)
  .filter((file) => {
    if (file === ".env.example") return false;
    if (file.startsWith("pnpm-lock.yaml")) return false;
    return !/\.(png|jpg|jpeg|gif|ico|woff2?)$/i.test(file);
  });

let total = 0;
for (const file of files) {
  let content = "";
  try {
    content = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const findings = scanTextForSecrets(content);
  for (const finding of findings) {
    total += 1;
    console.error(`${file}:${finding.line}: ${finding.name}`);
  }
}

if (total > 0) {
  console.error(`Secret scan failed with ${total} finding(s).`);
  process.exit(1);
}
console.log(`Secret scan OK (${files.length} tracked files).`);
