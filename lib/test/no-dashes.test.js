import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SCANNED = ["lib", "skill", "bench", "corpus", "scripts", "legacy", "docs", "essais", "examples", "plugins", ".claude-plugin", ".github", "README.md", "README.fr.md", "CONTRIBUTING.md", "CHANGELOG.md", "package.json"];
const EXTENSIONS = new Set([".js", ".mjs", ".json", ".md", ".html", ".css", ".tex", ".py", ".yml"]);

function files(path) {
  const stats = statSync(path, { throwIfNoEntry: false });
  if (!stats) return [];
  if (stats.isFile()) return EXTENSIONS.has(extname(path)) ? [path] : [];
  return readdirSync(path).flatMap((name) => files(join(path, name)));
}

test("no long dash anywhere in the repository", () => {
  const offenders = SCANNED
    .flatMap((entry) => files(join(ROOT, entry)))
    .filter((file) => /[\u2013\u2014]/.test(readFileSync(file, "utf8")));
  assert.deepEqual(offenders, []);
});
