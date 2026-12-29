import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function collectTsxFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const fullPath = path.join(directory, entry);
    if (statSync(fullPath).isDirectory()) {
      return collectTsxFiles(fullPath);
    }
    if (entry.endsWith(".tsx") && !entry.includes(".test.")) {
      return [fullPath];
    }
    return [];
  });
}

function findFormTags(source: string): string[] {
  const tags: string[] = [];
  const pattern = /<form\b/g;
  let match = pattern.exec(source);
  while (match) {
    let index = match.index + 5;
    let braces = 0;
    let quote: string | null = null;
    while (index < source.length) {
      const char = source[index];
      if (quote) {
        if (char === "\\") index += 1;
        else if (char === quote) quote = null;
      } else if (char === '"' || char === "'" || char === "`") {
        quote = char;
      } else if (char === "{") {
        braces += 1;
      } else if (char === "}") {
        braces -= 1;
      } else if (char === ">" && braces === 0) {
        break;
      }
      index += 1;
    }
    tags.push(source.slice(match.index, index + 1));
    match = pattern.exec(source);
  }
  return tags;
}

describe("formulários", () => {
  it("desativam a validação nativa do browser em todos os formulários", () => {
    const root = path.resolve(process.cwd(), "src");
    const missing = collectTsxFiles(root).flatMap((file) =>
      findFormTags(readFileSync(file, "utf8"))
        .filter((tag) => !tag.includes("noValidate"))
        .map((tag) => `${path.relative(root, file)}: ${tag.slice(0, 80)}`),
    );

    expect(missing).toEqual([]);
  });
});
