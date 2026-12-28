import { createHash } from "node:crypto";
import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const staticRoot = path.join(process.cwd(), ".next", "static");

function collectFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  const files: string[] = [];
  for (const entry of readdirSync(directory)) {
    const full = path.join(directory, entry);
    if (statSync(full).isDirectory()) {
      files.push(...collectFiles(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

const staticAssets = collectFiles(staticRoot).map((file) => {
  const relative = path.relative(staticRoot, file).split(path.sep).join("/");
  return `/_next/static/${relative}`;
});

const shellAssets = [
  "/offline",
  "/offline/eventos",
  "/offline/repertorio",
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/badge-72x72.png",
];

const assets = Array.from(new Set([...shellAssets, ...staticAssets])).sort();
const version = createHash("sha256")
  .update(JSON.stringify(assets))
  .digest("hex")
  .slice(0, 12);

const output = `self.__CANTICO_PRECACHE__ = ${JSON.stringify({ version, assets }, null, 2)};\n`;
const target = path.join(process.cwd(), "public", "sw-precache.js");
writeFileSync(target, output);
console.log(
  `Precache do service worker gerado: ${assets.length} assets (${version})`,
);
